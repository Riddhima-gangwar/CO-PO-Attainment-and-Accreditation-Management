import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action');
    const entityType = searchParams.get('entityType');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const skip = (page - 1) * limit;

    const admin = ['SUPER_ADMIN', 'INSTITUTION_ADMIN'].includes(session.role);
    if (admin && !session.institutionId) return NextResponse.json({ error: 'Institution required.' }, { status: 403 });
    const scope = admin ? { institutionId: session.institutionId } : {};
    const whereClause: import('@prisma/client').Prisma.AuditLogWhereInput = { ...scope };

    // Role-based scoping: Faculty can only see their own actions; Auditors, HODs, Coordinators, Admins can inspect institution-wide logs
    if (session.role === 'FACULTY') {
      whereClause.userId = session.userId;
    }

    if (action && action !== 'ALL') {
      whereClause.action = action;
    }

    if (entityType && entityType !== 'ALL') {
      whereClause.entityType = entityType;
    }

    if (search) {
      whereClause.OR = [
        { action: { contains: search } },
        { entityType: { contains: search } },
        { details: { contains: search } },
        { ipAddress: { contains: search } },
        { user: { fullName: { contains: search } } },
        { user: { email: { contains: search } } },
      ];
    }

    const [logs, total, distinctActions] = await Promise.all([
      prisma.auditLog.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where: whereClause }),
      prisma.auditLog.findMany({
        select: { action: true },
        where: scope,
        distinct: ['action'],
      }),
    ]);

    return NextResponse.json({
      success: true,
      logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      distinctActions: distinctActions.map((a) => a.action),
    });
  } catch (error) {
    console.error('Fetch audit logs error:', error);
    return NextResponse.json(
      { error: 'Internal server error while retrieving audit logs' },
      { status: 500 }
    );
  }
}
