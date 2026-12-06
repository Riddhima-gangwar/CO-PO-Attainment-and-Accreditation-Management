import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { SystemRole } from '@/lib/auth/roles';
import { hashPassword } from '@/lib/auth/password';
import { logAuditEvent } from '@/lib/audit';

const VALID_ROLES = new Set<SystemRole>([
  'SUPER_ADMIN',
  'INSTITUTION_ADMIN',
  'HOD',
  'PROGRAM_COORDINATOR',
  'ACCREDITATION_COORDINATOR',
  'FACULTY',
  'AUDITOR',
  'STUDENT',
]);

const ALLOWED_CREATE_ROLES: Record<string, Set<SystemRole>> = {
  SUPER_ADMIN: new Set<SystemRole>(['HOD', 'FACULTY']),
  INSTITUTION_ADMIN: new Set<SystemRole>(['HOD', 'FACULTY']),
};

const ALLOWED_GET_ROLES = new Set<string>(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'HOD']);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!ALLOWED_GET_ROLES.has(session.role)) {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get('departmentId');

    const whereClause =
      session.role === 'HOD'
        ? {
            institutionId: session.institutionId,
            departmentId: session.departmentId,
          }
        : {
            ...(session.role === 'SUPER_ADMIN' ? {} : { institutionId: session.institutionId }),
            ...(departmentId ? { departmentId } : {}),
          };

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        phone: true,
        lastLoginAt: true,
        createdAt: true,
        department: {
          select: { id: true, name: true, code: true },
        },
        institution: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Fetch users error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve users' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const allowedTargets = Object.hasOwn(ALLOWED_CREATE_ROLES, session.role)
      ? ALLOWED_CREATE_ROLES[session.role]
      : undefined;
    if (!allowedTargets) {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const body = await req.json();
    const { email, fullName, role, departmentId, institutionId, password, temporaryPassword, phone } = body;

    if (typeof role !== 'string' || !VALID_ROLES.has(role as SystemRole)) {
      return NextResponse.json(
        { error: 'Valid role is required' },
        { status: 400 }
      );
    }

    const targetRole = role as SystemRole;
    if (targetRole === 'SUPER_ADMIN' || !allowedTargets.has(targetRole)) {
      return NextResponse.json(
        { error: `Forbidden: ${session.role} cannot create ${targetRole} accounts` },
        { status: 403 }
      );
    }

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanFullName = typeof fullName === 'string' ? fullName.trim() : '';
    const rawPassword = typeof password === 'string' ? password : typeof temporaryPassword === 'string' ? temporaryPassword : '';

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'A valid email address is required' },
        { status: 400 }
      );
    }

    if (!cleanFullName) {
      return NextResponse.json(
        { error: 'Full Name is required' },
        { status: 400 }
      );
    }

    if (rawPassword.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: `User with email '${cleanEmail}' already exists` },
        { status: 409 }
      );
    }

    const resolvedInstitutionId =
      session.role === 'INSTITUTION_ADMIN'
        ? session.institutionId
        : typeof institutionId === 'string' && institutionId.trim()
          ? institutionId.trim()
          : session.institutionId;

    if (!resolvedInstitutionId) {
      return NextResponse.json(
        { error: 'Institution scope is required' },
        { status: 400 }
      );
    }

    const resolvedDepartmentId =
      typeof departmentId === 'string' && departmentId.trim()
        ? departmentId.trim()
        : null;

    if (!resolvedDepartmentId) {
      return NextResponse.json(
        { error: 'A valid departmentId is required' },
        { status: 400 }
      );
    }

    const department = await prisma.department.findUnique({
      where: { id: resolvedDepartmentId },
      select: { id: true, institutionId: true },
    });

    if (!department || department.institutionId !== resolvedInstitutionId) {
      return NextResponse.json(
        { error: 'Department does not belong to this institution' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(rawPassword);

    let user;
    try {
      user = await prisma.user.create({
        data: {
          email: cleanEmail,
          fullName: cleanFullName,
          role: targetRole,
          passwordHash,
          phone: typeof phone === 'string' && phone.trim() ? phone.trim() : null,
          institutionId: resolvedInstitutionId,
          departmentId: resolvedDepartmentId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
        },
      });
    } catch (err: unknown) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: string }).code === 'P2002'
      ) {
        return NextResponse.json(
          { error: `User with email '${cleanEmail}' already exists` },
          { status: 409 }
        );
      }
      throw err;
    }

    await logAuditEvent({
      userId: session.userId,
      institutionId: resolvedInstitutionId,
      action: 'CREATE_USER',
      entityType: 'USER',
      entityId: user.id,
      details: {
        createdBy: session.userId,
        createdByRole: session.role,
        targetUserId: user.id,
        email: user.email,
        role: user.role,
      },
    });

    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}
