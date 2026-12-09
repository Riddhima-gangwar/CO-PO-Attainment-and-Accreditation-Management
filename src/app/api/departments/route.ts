import { adminFailure, mutate, writeDepartment } from '@/lib/admin/governance';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole, hasResourceScope } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    let requestedInstId = searchParams.get('institutionId') || session.institutionId;

    if (['SUPER_ADMIN','INSTITUTION_ADMIN'].includes(session.role) && (!session.institutionId || requestedInstId !== session.institutionId))
      return NextResponse.json({ error: 'Institution outside your scope.' }, { status: 403 });
    if (!requestedInstId) {
      const defaultInst = await prisma.institution.findFirst();
      requestedInstId = defaultInst?.id;
    }

    if (!requestedInstId) {
      return NextResponse.json({ error: 'Institution ID required' }, { status: 400 });
    }

    // Verify scope
    if (session.role !== 'SUPER_ADMIN' && session.institutionId && session.institutionId !== requestedInstId) {
      return NextResponse.json({ error: 'Forbidden: Cannot access other institutions' }, { status: 403 });
    }

    const departments = await prisma.department.findMany({
      where: { institutionId: requestedInstId },
      include: {
        users: {
          where: { role: 'HOD' },
          select: { id: true, fullName: true, email: true },
          take: 1,
        },
        programs: {
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: { users: true, programs: true, students: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ departments });
  } catch (error) {
    console.error('Fetch departments error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve departments' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return mutate(req, (tx, ctx, body) => writeDepartment(tx, ctx, body, true), 201);
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (['SUPER_ADMIN', 'INSTITUTION_ADMIN'].includes(session.role)) return mutate(req, (tx, ctx, body) => writeDepartment(tx, ctx, body, false));

    const body = await req.json();
    const { id, name, description, status } = body;

    if (!id) {
      return NextResponse.json({ error: 'Department ID is required' }, { status: 400 });
    }

    const dept = await prisma.department.findUnique({ where: { id } });
    if (!dept) {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 });
    }

    // Verify scope: HOD can only update their own department; Institution admin can update any department in their institution
    const isAllowed = hasResourceScope({
      userRole: session.role,
      userInstitutionId: session.institutionId,
      userDepartmentId: session.departmentId,
      targetInstitutionId: dept.institutionId,
      targetDepartmentId: dept.id,
    });

    if (!isAllowed || !isAuthorizedRole(session.role, 'HOD')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient scope or role' }, { status: 403 });
    }

    const updated = await prisma.department.update({
      where: { id },
      data: {
        ...(name ? { name: name.trim() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {}),
        ...(status ? { status } : {}),
      },
    });

    await logAuditEvent({
      userId: session.userId,
      institutionId: dept.institutionId,
      action: 'UPDATE_DEPARTMENT',
      entityType: 'DEPARTMENT',
      entityId: dept.id,
      details: { name: updated.name, status: updated.status },
    });

    return NextResponse.json({ success: true, department: updated });
  } catch (error) {
    return adminFailure(error);
  }
}
