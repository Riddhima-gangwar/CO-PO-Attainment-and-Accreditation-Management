import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN', 'HOD']);

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!ADMIN_ROLES.has(user.role)) {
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
    if (!ADMIN_ROLES.has(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Super Admin access required.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
    const role = body?.role === 'HOD' ? 'HOD' : body?.role === 'FACULTY' ? 'FACULTY' : null;
    const departmentId =
      typeof body?.departmentId === 'string' && body.departmentId.trim()
        ? body.departmentId.trim()
        : null;
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !fullName || !role || !departmentId || password.length < 6) {
      return NextResponse.json(
        { error: 'Email, fullName, role (HOD/FACULTY), departmentId, and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    const dept = await prisma.department.findUnique({
      where: { id: departmentId },
      select: { id: true, institutionId: true },
    });
    if (!dept) {
      return NextResponse.json({ error: 'Department not found.' }, { status: 404 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await prisma.user.create({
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
    if (!ADMIN_ROLES.has(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Super Admin access required.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const targetUserId = typeof body?.userId === 'string' ? body.userId.trim() : '';
    const status = body?.status === 'ACTIVE' || body?.status === 'INACTIVE' ? body.status : null;
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!targetUserId) {
      return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (status) data.status = status;
    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: 'New password must be at least 6 characters.' },
          { status: 400 }
        );
      }
      data.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update.' }, { status: 400 });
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
        departmentId: true,
        department: { select: { id: true, code: true, name: true } },
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error('PATCH /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 500 });
  }
}
