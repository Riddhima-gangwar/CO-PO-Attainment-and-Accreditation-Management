import { staffMutation } from '@/lib/admin/governance';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

const ALLOWED_GET_ROLES = new Set<string>(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'HOD']);


export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!ALLOWED_GET_ROLES.has(session.role)) {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    if (!session.institutionId && session.role !== 'HOD') return NextResponse.json({ error: 'Institution required' }, { status: 403 });
    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get('departmentId');

    const whereClause =
      session.role === 'HOD'
        ? {
            institutionId: session.institutionId,
            departmentId: session.departmentId,
          }
        : {
            institutionId: session.institutionId,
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
  return staffMutation(req);
}
