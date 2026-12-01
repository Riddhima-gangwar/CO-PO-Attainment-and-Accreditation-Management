import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { hashPassword } from '@/lib/auth/password';
import { logAuditEvent } from '@/lib/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get('departmentId');

    const users = await prisma.user.findMany({
      where: {
        ...(session.role === 'SUPER_ADMIN' ? {} : { institutionId: session.institutionId }),
        ...(departmentId ? { departmentId } : {}),
      },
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

    if (!isAuthorizedRole(session.role, 'INSTITUTION_ADMIN') && session.role !== 'HOD') {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const body = await req.json();
    const { email, fullName, role, departmentId, temporaryPassword, phone } = body;

    if (!email || !fullName || !role) {
      return NextResponse.json(
        { error: 'Email, Full Name, and Role are required' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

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

    const defaultPass = temporaryPassword || 'Welcome@123';
    const passwordHash = await hashPassword(defaultPass);

    const user = await prisma.user.create({
      data: {
        email: cleanEmail,
        fullName: fullName.trim(),
        role,
        passwordHash,
        phone: phone?.trim() || null,
        institutionId: session.institutionId,
        departmentId: departmentId || (session.role === 'HOD' ? session.departmentId : null),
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

    await logAuditEvent({
      userId: session.userId,
      institutionId: session.institutionId,
      action: 'CREATE_USER',
      entityType: 'USER',
      entityId: user.id,
      details: { email: user.email, role: user.role },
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
