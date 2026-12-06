import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/password';
import { logAuditEvent } from '@/lib/audit';

const ALLOWED_TARGET_ROLES: Record<string, 'HOD' | 'FACULTY'> = {
  HOD: 'HOD',
  FACULTY: 'FACULTY',
};

const VALID_SYSTEM_ROLES = new Set([
  'SUPER_ADMIN',
  'INSTITUTION_ADMIN',
  'HOD',
  'PROGRAM_COORDINATOR',
  'ACCREDITATION_COORDINATOR',
  'FACULTY',
  'AUDITOR',
  'STUDENT',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Super Admin access required.' },
        { status: 403 }
      );
    }

    const [users, departments] = await Promise.all([
      prisma.user.findMany({
        where: { role: { in: ['HOD', 'FACULTY'] } },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          phone: true,
          departmentId: true,
          department: { select: { id: true, code: true, name: true } },
          createdAt: true,
        },
        orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
      }),
      prisma.department.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, code: true, name: true, institutionId: true },
        orderBy: { code: 'asc' },
      }),
    ]);

    return NextResponse.json({ users, departments });
  } catch (error) {
    console.error('GET /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to load users.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Super Admin access required.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
    const rawRole = typeof body?.role === 'string' ? body.role.trim() : '';
    const departmentId =
      typeof body?.departmentId === 'string' && body.departmentId.trim()
        ? body.departmentId.trim()
        : null;
    const requestedInstitutionId =
      typeof body?.institutionId === 'string' && body.institutionId.trim()
        ? body.institutionId.trim()
        : user.institutionId || null;
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!rawRole || !VALID_SYSTEM_ROLES.has(rawRole)) {
      return NextResponse.json({ error: 'Valid role is required.' }, { status: 400 });
    }

    if (!Object.hasOwn(ALLOWED_TARGET_ROLES, rawRole)) {
      return NextResponse.json(
        { error: `Forbidden: Cannot create ${rawRole} accounts.` },
        { status: 403 }
      );
    }
    const role = ALLOWED_TARGET_ROLES[rawRole];

    if (!email || !EMAIL_REGEX.test(email) || !fullName || !departmentId || password.length < 8) {
      return NextResponse.json(
        { error: 'Valid email, fullName, departmentId, and password (min 8 chars) are required.' },
        { status: 400 }
      );
    }

    const dept = await prisma.department.findUnique({
      where: { id: departmentId },
      select: { id: true, institutionId: true },
    });
    if (!dept || (requestedInstitutionId && dept.institutionId !== requestedInstitutionId)) {
      return NextResponse.json(
        { error: 'Department does not belong to this institution.' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    let created;
    try {
      created = await prisma.user.create({
        data: {
          email,
          fullName,
          role,
          departmentId: dept.id,
          institutionId: dept.institutionId,
          passwordHash,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          departmentId: true,
          department: { select: { id: true, code: true, name: true } },
        },
      });
    } catch (err: unknown) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: string }).code === 'P2002'
      ) {
        return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 });
      }
      throw err;
    }

    await logAuditEvent({
      userId: user.id,
      institutionId: dept.institutionId,
      action: 'CREATE_USER',
      entityType: 'USER',
      entityId: created.id,
      details: { createdBy: user.id, targetUserId: created.id, email: created.email, role: created.role },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to create user.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Super Admin access required.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if ('role' in body || 'email' in body || 'institutionId' in body) {
      return NextResponse.json(
        { error: 'Fields role, email, and institutionId cannot be modified.' },
        { status: 400 }
      );
    }

    const targetUserId = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (!targetUserId) {
      return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true, institutionId: true, status: true },
    });
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    if (targetUser.id === user.id && body.status === 'INACTIVE') {
      return NextResponse.json(
        { error: 'Forbidden: Cannot deactivate your own account.' },
        { status: 403 }
      );
    }

    if (targetUser.role !== 'HOD' && targetUser.role !== 'FACULTY') {
      return NextResponse.json(
        { error: `Forbidden: Cannot modify ${targetUser.role} accounts.` },
        { status: 403 }
      );
    }

    const data: Record<string, unknown> = {};
    const changedFields: string[] = [];

    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      data.fullName = body.fullName.trim();
      changedFields.push('fullName');
    }
    if (body.phone !== undefined) {
      data.phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null;
      changedFields.push('phone');
    }
    if (body.status === 'ACTIVE' || body.status === 'INACTIVE') {
      data.status = body.status;
      changedFields.push(`status:${body.status}`);
    }
    if (typeof body.departmentId === 'string' && body.departmentId.trim()) {
      const dept = await prisma.department.findUnique({
        where: { id: body.departmentId.trim() },
        select: { id: true, institutionId: true },
      });
      if (!dept || (targetUser.institutionId && dept.institutionId !== targetUser.institutionId)) {
        return NextResponse.json(
          { error: 'Department does not belong to this institution.' },
          { status: 400 }
        );
      }
      data.departmentId = dept.id;
      changedFields.push('departmentId');
    }

    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (newPassword) {
      if (newPassword.length < 8) {
        return NextResponse.json(
          { error: 'New password must be at least 8 characters.' },
          { status: 400 }
        );
      }
      data.passwordHash = await hashPassword(newPassword);
      changedFields.push('passwordReset');
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update.' }, { status: 400 });
    }

    if (data.status === 'INACTIVE' || newPassword) {
      data.tokenVersion = { increment: 1 };
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        phone: true,
        departmentId: true,
        department: { select: { id: true, code: true, name: true } },
      },
    });

    if (data.status === 'INACTIVE') {
      await prisma.passwordResetToken.deleteMany({
        where: { userId: targetUserId, usedAt: null },
      });
    }

    await logAuditEvent({
      userId: user.id,
      institutionId: targetUser.institutionId,
      action: data.status === 'INACTIVE' ? 'DEACTIVATE_USER' : 'UPDATE_USER',
      entityType: 'USER',
      entityId: updated.id,
      details: { updatedBy: user.id, targetUserId: updated.id, changedFields },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error('PATCH /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 500 });
  }
}
