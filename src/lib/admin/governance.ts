import { capitalizeDepartmentName } from './department-name';
import { inviteStatus } from '@/lib/auth/staff-invite';
import { Prisma } from '@prisma/client';
import { getCurrentSession } from '@/lib/auth/session';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/auth/password';

export class AdminError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export async function adminContext() {
  const actor = await getCurrentSession();
  if (!actor) throw new AdminError('Sign in to continue.', 401);
  if (!['SUPER_ADMIN', 'INSTITUTION_ADMIN'].includes(actor.role) || !actor.institutionId)
    throw new AdminError('An administrator assigned to an institution is required.', 403);
  return { actorId: actor.userId, institutionId: actor.institutionId, role: actor.role };
}

type Context = Awaited<ReturnType<typeof adminContext>>;
type Tx = Prisma.TransactionClient;
type Body = Record<string, unknown>;
export const userFields = {
  id: true, email: true, fullName: true, role: true, status: true, phone: true,
  departmentId: true, department: { select: { id: true, code: true, name: true } },
  lastLoginAt: true, updatedAt: true,
} as const;
const roles = ['FACULTY', 'HOD'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(body: Body, key: string, max = 150) {
  const value = body[key];
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    throw new AdminError('Enter a valid ' + key + '.');
  return value.trim();
}

function supportedRole(role: string) {
  if (!roles.includes(role)) throw new AdminError('Only Faculty and HOD roles can be assigned.', 403);
  return role;
}

async function credential(value: unknown) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72)
    throw new AdminError('Use at least 8 characters and at most 72 bytes for the password.');
  return hashPassword(value);
}

async function audit(tx: Tx, ctx: Context, action: string, entityType: string, entityId: string, details: Body = {}) {
  await tx.auditLog.create({ data: { institutionId: ctx.institutionId, userId: ctx.actorId,
    action, entityType, entityId, details: JSON.stringify(details) } });
}

async function department(tx: Tx, ctx: Context, id: string) {
  const dept = await tx.department.findFirst({ where: { id, institutionId: ctx.institutionId, status: 'ACTIVE' } });
  if (!dept) throw new AdminError('Choose an active department in your institution.');
  return dept;
}

async function ensureVacancy(tx: Tx, departmentId: string, id?: string) {
  if (await tx.user.count({ where: { departmentId, role: 'HOD', status: { in: ['ACTIVE', inviteStatus] }, id: { not: id } } }))
    throw new AdminError('This department already has an active or invited HOD. Review its staff assignments first.', 409);
}

async function revoke(tx: Tx, ctx: Context, id: string) {
  await tx.user.update({ where: { id }, data: { tokenVersion: { increment: 1 } } });
  await tx.passwordResetToken.deleteMany({ where: { userId: id, usedAt: null } });
  await audit(tx, ctx, 'REVOKE_SESSIONS', 'USER', id);
}

export async function writeStaff(tx: Tx, ctx: Context, body: Body, create: boolean) {
  const { institutionId } = ctx;
  if (create) {
    const role = supportedRole(field(body, 'role'));
    const email = field(body, 'email', 254).toLowerCase();
    if (!emailPattern.test(email)) throw new AdminError('Enter a valid email address.');
    const dept = await department(tx, ctx, field(body, 'departmentId'));
    if (role === 'HOD') await ensureVacancy(tx, dept.id);
    const user = await tx.user.create({ data: { institutionId, departmentId: dept.id, role, email,
      fullName: field(body, 'fullName'), status: 'ACTIVE', passwordHash: await credential(body.password) }, select: userFields });
    await audit(tx, ctx, 'CREATE_USER', 'USER', user.id, { role, departmentId: dept.id });
    return { user, message: 'Staff account created.' };
  }
  const id = field(body, 'userId');
  const target = await tx.user.findFirst({ where: { id, institutionId, role: { not: 'STUDENT' } }, select: userFields });
  if (!target) throw new AdminError('Staff account not found.', 404);
  if (body.action === 'review') {
    if (target.status !== 'ACTIVE') throw new AdminError('Only active accounts can be reviewed.', 409);
    if (('reviewedRole' in body && body.reviewedRole !== target.role) ||
        ('reviewedDepartment' in body && body.reviewedDepartment !== (target.departmentId || '')))
      throw new AdminError('Access changed since you opened the review. Refresh and review the current assignment.', 409);
    if (id === ctx.actorId || (!roles.includes(target.role) && ctx.role !== 'SUPER_ADMIN'))
      throw new AdminError('This account needs review by another authorized administrator.', 403);
    await audit(tx, ctx, 'ACCESS_REVIEW', 'USER', id, { role: target.role, departmentId: target.departmentId, status: target.status });
    return { user: target };
  }
  if (body.action === 'revoke' && !roles.includes(target.role)) {
    if (ctx.role !== 'SUPER_ADMIN' || target.id === ctx.actorId || target.status !== 'ACTIVE')
      throw new AdminError('A different Super Admin must revoke these sessions.', 403);
    await revoke(tx, ctx, id);
    return { user: target };
  }
  if (!roles.includes(target.role) || id === ctx.actorId) throw new AdminError('This account is protected.', 403);
  if (target.status === inviteStatus && body.status !== 'INACTIVE' && !(body.status === 'ACTIVE' && body.newPassword))
    throw new AdminError('Set a password to activate this account or deactivate it.');
  if ('email' in body || 'institutionId' in body) throw new AdminError('Email and institution are fixed.');
  const data: Prisma.UserUncheckedUpdateInput = {};
  const changes: Record<string, string[]> = {};
  const update = (key: 'status'|'role'|'departmentId'|'phone'|'fullName', next: string) => {
    if ((target[key] ?? '') !== next) {
      data[key] = next;
      changes[key] = [target[key] ?? '', next];
    }
  };
  if ('fullName' in body) update('fullName', field(body, 'fullName'));
  if ('phone' in body) {
    if (typeof body.phone !== 'string' || body.phone.length > 32) throw new AdminError('Enter a valid phone number.');
    update('phone', body.phone.trim());
  }
  if ('departmentId' in body) update('departmentId', (await department(tx, ctx, field(body, 'departmentId'))).id);
  if ('role' in body) update('role', supportedRole(field(body, 'role')));
  if ('status' in body) {
    const status = field(body, 'status');
    if (!['ACTIVE','INACTIVE'].includes(status)) throw new AdminError('Invalid status.');
    update('status', status);
  }
  if ((changes.role || changes.departmentId || changes.status) && (data.role ?? target.role) === 'HOD' && (data.status ?? target.status) === 'ACTIVE') {
    const dept = await department(tx, ctx, String(data.departmentId ?? target.departmentId));
    await ensureVacancy(tx, dept.id, id);
  }
  if ('newPassword' in body) data.passwordHash = await credential(body.newPassword);
  if (!Object.keys(data).length && body.action !== 'revoke') throw new AdminError('No changes to save.');
  if (changes.role || changes.departmentId || changes.status || data.passwordHash || body.action === 'revoke') await revoke(tx, ctx, id);
  const user = await tx.user.update({ where: { id }, data, select: userFields });
  if (Object.keys(changes).length) await audit(tx, ctx, changes.status ? (user.status === 'ACTIVE' ? 'ACTIVATE_USER' : 'DEACTIVATE_USER') : 'UPDATE_USER', 'USER', id, changes);
  if (data.passwordHash) await audit(tx, ctx, 'RESET_PASSWORD', 'USER', id);
  return { user };
}

export async function writeDepartment(tx: Tx, ctx: Context, b: Body, create: boolean) {
  const { institutionId } = ctx;
  const id = create ? undefined : field(b, 'id');
  const existing = id ? await tx.department.findFirst({ where: { id, institutionId }, include: { _count: { select: { users: true, programs: true, students: true } } } }) : null;
  if (id && !existing) throw new AdminError('Department not found.', 404);
  if (id && 'hodId' in b) {
    if (existing?.status !== 'ACTIVE') throw new AdminError('Activate this department before assigning a head.');
    const hodId = field(b, 'hodId');
    const members = await tx.user.findMany({
      where: { institutionId, departmentId: id, OR: [
        { id: hodId, role: { in: roles }, status: 'ACTIVE' },
        { role: 'HOD', status: { in: ['ACTIVE', inviteStatus] } },
      ] }, select: { id: true, fullName: true, role: true, status: true },
    });
    const candidate = members.find(member => member.id === hodId && member.status === 'ACTIVE');
    if (!candidate) throw new AdminError('Select an active staff member from this department.');
    if (members.some(member => member.status === inviteStatus))
      throw new AdminError('Deactivate the pending HOD account before replacing this department head.', 409);
    const previous = members.filter(member => member.role === 'HOD' && member.id !== hodId);
    const changed = candidate.role === 'HOD' ? previous : [...previous, candidate];
    if (!changed.length) return { department: existing, message: candidate.fullName + ' is already the sole HOD.' };
    if (previous.length) await tx.user.updateMany({
      where: { institutionId, departmentId: id, id: { in: previous.map(member => member.id) } },
      data: { role: 'FACULTY', tokenVersion: { increment: 1 } },
    });
    if (candidate.role !== 'HOD') await tx.user.update({
      where: { id: hodId }, data: { role: 'HOD', tokenVersion: { increment: 1 } },
    });
    await tx.passwordResetToken.deleteMany({ where: { userId: { in: changed.map(member => member.id) }, usedAt: null } });
    const actor = { institutionId, userId: ctx.actorId };
    await tx.auditLog.createMany({ data: [
      ...changed.flatMap(member => [
        { ...actor, action: 'UPDATE_USER', entityType: 'USER', entityId: member.id,
          details: JSON.stringify({ role: [member.role, member.id === hodId ? 'HOD' : 'FACULTY'] }) },
        { ...actor, action: 'REVOKE_SESSIONS', entityType: 'USER', entityId: member.id },
      ]),
      { ...actor, action: 'ASSIGN_HOD', entityType: 'DEPARTMENT', entityId: id,
        details: JSON.stringify({ hodId, replaced: previous.map(member => member.id) }) },
    ] });
    return { department: existing, message: candidate.fullName + ' is now the sole HOD of ' + existing.code + '.' };
  }
  const submittedName = b.name === undefined && existing ? existing.name : field(b,'name');
  const name = create ? capitalizeDepartmentName(submittedName) : submittedName;
  const code = b.code === undefined && existing ? existing.code : field(b,'code',32).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(code)) throw new AdminError('Use letters, numbers, underscores or hyphens for the code.');
  const status = b.status ?? existing?.status ?? 'ACTIVE';
  if (status !== 'ACTIVE' && status !== 'INACTIVE') throw new AdminError('Invalid department status.');
  if (status === 'INACTIVE' && existing?.status === 'ACTIVE' && Object.values(existing._count).some(Boolean))
    throw new AdminError('Reassign linked staff, programs and students before deactivation.', 409);
  const description = typeof b.description === 'string' ? b.description.trim() : existing?.description;
  const data = { name, code, status, description };
  const dept = id ? await tx.department.update({ where: { id }, data }) : await tx.department.create({ data: { ...data, institutionId } });
  await audit(tx, ctx, create ? 'CREATE_DEPARTMENT' : 'UPDATE_DEPARTMENT','DEPARTMENT',dept.id,{ name, code, status });
  return { department: dept };
}

export async function writeInstitution(tx: Tx, ctx: Context, b: Body) {
  if (b.id && b.id !== ctx.institutionId) throw new AdminError('Institution outside your scope.',403);
  const data: Record<string,string> = {};
  for (const key of ['name','code','legalName','address','contactEmail','contactPhone','website']) {
    if (key in b) {
      if (typeof b[key] !== 'string' || b[key].length > 500) throw new AdminError('Invalid ' + key);
      data[key] = b[key].trim();
    }
  }
  if ('name' in data && !data.name || 'contactEmail' in data && !emailPattern.test(data.contactEmail)) throw new AdminError('Enter a name and valid contact email.');
  if ('code' in data && !/^[A-Z0-9_-]{1,32}$/.test(data.code)) throw new AdminError('Use an uppercase institution code.');
  if (!Object.keys(data).length) throw new AdminError('Choose an institution field to update.');
  if (data.website && !/^https?:$/.test(URL.canParse(data.website) ? new URL(data.website).protocol : ''))
    throw new AdminError('Enter a website with an http or https address.');
  const institution = await tx.institution.update({ where: { id: ctx.institutionId }, data });
  await audit(tx, ctx,'UPDATE_INSTITUTION_PROFILE','INSTITUTION',institution.id,{ fields: Object.keys(data) });
  return { institution };
}

export function adminFailure(error: unknown) {
  if (error instanceof Prisma.PrismaClientInitializationError ||
      (error instanceof Prisma.PrismaClientKnownRequestError && ['P1001','P1002','P1017'].includes(error.code)))
    return Response.json({ error: 'Could not connect to the database. Check the Neon connection and try again.' }, { status: 503 });
  if (error instanceof AdminError) return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002','P2034'].includes(error.code))
    return Response.json({ error: error.code === 'P2002' ? 'Email or code already in use.' : 'Another administrator changed this record. Refresh and retry.' }, { status: 409 });
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    console.error('Admin database request failed', error.code);
    if (['P2028','P2024'].includes(error.code)) return Response.json({ error: 'Database timeout. Refresh and retry.' }, { status: 503 });
    if (['P2021','P2022'].includes(error.code)) return Response.json({ error: 'The database schema is missing a required table or column. Check the Prisma schema for this installation.' }, { status: 503 });
  } else console.error('Admin request failed', error instanceof Error ? error.name : 'Unknown error');
  return Response.json({ error: 'Administration data is temporarily unavailable.' }, { status: 503 });
}

async function adminRequest(req: Request) {
  const ctx = await adminContext();
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AdminError('Invalid request.');
  if (body.institutionId && body.institutionId !== ctx.institutionId) throw new AdminError('Institution outside your scope.', 403);
  return { ctx, body };
}

export async function mutate(req: Request, write: (tx: Tx, ctx: Context, body: Body) => Promise<object>, status = 200) {
  try {
    const { ctx, body } = await adminRequest(req);
    const run = () => prisma.$transaction(tx => write(tx, ctx, body), {
      isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000,
    });
    const result = await run().catch(async error => {
      // Assigning the same head twice is idempotent. Retry only this operation,
      // using a fresh transaction after the previous one has closed.
      const assigningHead = req.method === 'PUT' && new URL(req.url).pathname === '/api/departments' && typeof body.hodId === 'string';
      if (assigningHead && error instanceof Prisma.PrismaClientKnownRequestError &&
          ['P2028','P2034'].includes(error.code)) return run();
      throw error;
    });
    return Response.json({ success: true, ...result }, { status });
  } catch (error) { return adminFailure(error); }
}

export function staffMutation(req: Request) {
  const create = req.method === 'POST';
  return mutate(req, (tx, ctx, body) => writeStaff(tx, ctx, body, create), create ? 201 : 200);
}
