import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

const VALID_INTERVENTION_TYPES = new Set([
  'Remedial Class',
  'Problem Clinic',
  'Extra Assessment',
  'Attendance Warning',
  'Marks Entry Reminder',
]);

async function resolveTargetDepartmentId(
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  requestedDepartmentId: string | null
): Promise<string | null> {
  const isAdmin = ADMIN_ROLES.has(user.role);
  if (!isAdmin && user.role !== 'HOD') return null;
  if (isAdmin && requestedDepartmentId) {
    return requestedDepartmentId;
  }
  if (user.departmentId) {
    return user.departmentId;
  }
  if (isAdmin) {
    const firstDept = await prisma.department.findFirst({
      where: {
        status: 'ACTIVE',
        ...(user.institutionId ? { institutionId: user.institutionId } : {}),
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    return firstDept?.id ?? null;
  }
  return null;
}

function parseDirective(log: {
  id: string;
  createdAt: Date;
  details: string | null;
  user: { fullName: string } | null;
}) {
  let meta: Record<string, any> = {};
  try {
    meta = log.details ? JSON.parse(log.details) : {};
  } catch {
    meta = {};
  }

  return {
    id: log.id,
    departmentId: meta.departmentId || null,
    courseId: meta.courseId || null,
    courseCode: meta.courseCode || '—',
    coCode: meta.coCode || null,
    section: meta.section || 'All Sections',
    facultyId: meta.facultyId || null,
    facultyName: meta.facultyName || 'Course Faculty',
    studentId: meta.studentId || null,
    interventionType: meta.interventionType || 'Problem Clinic',
    dueDate: meta.dueDate || null,
    notes: meta.notes || '',
    status: (meta.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN') as 'OPEN' | 'RESOLVED',
    issuedBy: meta.issuedBy || log.user?.fullName || 'HOD',
    resolvedBy: meta.resolvedBy || null,
    resolvedAt: meta.resolvedAt || null,
    createdAt: log.createdAt,
  };
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;
    const targetDepartmentId = await resolveTargetDepartmentId(user, requestedDepartmentId);

    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    const logs = await prisma.auditLog.findMany({
      where: {
        action: 'ISSUE_CQI_DIRECTIVE',
        entityType: 'DEPARTMENT',
        entityId: targetDepartmentId,
      },
      include: {
        user: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const directives = logs.map(parseDirective);
    const openCount = directives.filter((d) => d.status === 'OPEN').length;
    const resolvedCount = directives.filter((d) => d.status === 'RESOLVED').length;

    return NextResponse.json({
      success: true,
      departmentId: targetDepartmentId,
      openCount,
      resolvedCount,
      directives,
    });
  } catch (error) {
    console.error('HOD CQI GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load CQI directives' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
    }

    const requestedDepartmentId =
      typeof body.departmentId === 'string' ? body.departmentId.trim() : null;
    const targetDepartmentId = await resolveTargetDepartmentId(user, requestedDepartmentId);

    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    const courseCode = typeof body.courseCode === 'string' ? body.courseCode.trim() : '';
    const interventionType =
      typeof body.interventionType === 'string' && VALID_INTERVENTION_TYPES.has(body.interventionType.trim())
        ? body.interventionType.trim()
        : 'Problem Clinic';

    if (!courseCode) {
      return NextResponse.json({ error: 'courseCode is required' }, { status: 400 });
    }

    const metadata = {
      departmentId: targetDepartmentId,
      courseId: typeof body.courseId === 'string' ? body.courseId.trim() : null,
      courseCode,
      coCode: typeof body.coCode === 'string' && body.coCode.trim() ? body.coCode.trim() : null,
      section: typeof body.section === 'string' && body.section.trim() ? body.section.trim() : 'All Sections',
      facultyId: typeof body.facultyId === 'string' && body.facultyId.trim() ? body.facultyId.trim() : null,
      facultyName:
        typeof body.facultyName === 'string' && body.facultyName.trim()
          ? body.facultyName.trim()
          : 'Course Faculty',
      studentId: typeof body.studentId === 'string' && body.studentId.trim() ? body.studentId.trim() : null,
      interventionType,
      dueDate: typeof body.dueDate === 'string' && body.dueDate.trim() ? body.dueDate.trim() : null,
      notes: typeof body.notes === 'string' ? body.notes.trim() : '',
      status: 'OPEN',
      issuedBy: user.fullName,
    };

    const created = await prisma.auditLog.create({
      data: {
        institutionId: user.institutionId,
        userId: user.id,
        action: 'ISSUE_CQI_DIRECTIVE',
        entityType: 'DEPARTMENT',
        entityId: targetDepartmentId,
        details: JSON.stringify(metadata),
      },
      include: {
        user: { select: { fullName: true } },
      },
    });

    return NextResponse.json(
      {
        success: true,
        directive: parseDirective(created),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('HOD CQI POST error:', error);
    return NextResponse.json(
      { error: 'Failed to issue CQI directive' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    const requestedDepartmentId =
      typeof body?.departmentId === 'string' ? body.departmentId.trim() : null;

    if (!id) {
      return NextResponse.json({ error: 'Directive id is required' }, { status: 400 });
    }

    const targetDepartmentId = await resolveTargetDepartmentId(user, requestedDepartmentId);
    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    const existing = await prisma.auditLog.findFirst({
      where: {
        id,
        action: 'ISSUE_CQI_DIRECTIVE',
        entityType: 'DEPARTMENT',
        entityId: targetDepartmentId,
      },
      include: {
        user: { select: { fullName: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'CQI directive not found in your department' }, { status: 404 });
    }

    let meta: Record<string, any> = {};
    try {
      meta = existing.details ? JSON.parse(existing.details) : {};
    } catch {
      meta = {};
    }

    const resolvedAt = new Date().toISOString();
    const updatedMeta = {
      ...meta,
      status: 'RESOLVED',
      resolvedAt,
      resolvedBy: user.fullName,
    };

    const [updated] = await prisma.$transaction([
      prisma.auditLog.update({
        where: { id: existing.id },
        data: { details: JSON.stringify(updatedMeta) },
        include: { user: { select: { fullName: true } } },
      }),
      prisma.auditLog.create({
        data: {
          institutionId: user.institutionId,
          userId: user.id,
          action: 'RESOLVE_CQI_DIRECTIVE',
          entityType: 'DEPARTMENT',
          entityId: targetDepartmentId,
          details: JSON.stringify({
            directiveId: existing.id,
            courseCode: meta.courseCode,
            coCode: meta.coCode || null,
            resolvedBy: user.fullName,
            resolvedAt,
          }),
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      directive: parseDirective(updated),
    });
  } catch (error) {
    console.error('HOD CQI PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to resolve CQI directive' },
      { status: 500 }
    );
  }
}
