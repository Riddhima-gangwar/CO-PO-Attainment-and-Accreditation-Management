import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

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

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const requestedDepartmentId =
      typeof body?.departmentId === 'string' ? body.departmentId.trim() : null;
    const targetDepartmentId = await resolveTargetDepartmentId(user, requestedDepartmentId);

    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    const department = await prisma.department.findUnique({
      where: { id: targetDepartmentId },
      select: { id: true, code: true, name: true, institutionId: true },
    });

    if (!department) {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 });
    }

    const [courses, attainmentRuns, programRuns] = await Promise.all([
      prisma.course.findMany({
        where: { program: { departmentId: targetDepartmentId }, status: 'ACTIVE' },
        select: {
          id: true,
          code: true,
          name: true,
          courseOutcomes: { select: { id: true, code: true } },
        },
        orderBy: { code: 'asc' },
      }),
      prisma.attainmentRun.findMany({
        where: {
          courseOffering: { course: { program: { departmentId: targetDepartmentId } } },
        },
        select: {
          id: true,
          courseOfferingId: true,
          overallScore: true,
          status: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.programAttainmentRun.findMany({
        where: { program: { departmentId: targetDepartmentId } },
        select: {
          id: true,
          programId: true,
          overallPoScore: true,
          status: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const lockedAt = new Date().toISOString();
    const lockedBy = user.fullName;

    const snapshotPayload = {
      departmentId: department.id,
      departmentCode: department.code,
      coursesCount: courses.length,
      courses: courses.map((c) => ({
        code: c.code,
        coCount: c.courseOutcomes.length,
      })),
      attainmentRuns: attainmentRuns.map((r) => ({
        id: r.id,
        overallScore: r.overallScore,
      })),
      programRuns: programRuns.map((p) => ({
        id: p.id,
        overallPoScore: p.overallPoScore,
      })),
      lockedAt,
      lockedById: user.id,
    };

    const sha256Hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(snapshotPayload))
      .digest('hex');

    const summary = {
      departmentCode: department.code,
      departmentName: department.name,
      coursesCount: courses.length,
      attainmentRunsLocked: attainmentRuns.length,
      programRunsLocked: programRuns.length,
    };

    await prisma.$transaction([
      prisma.attainmentRun.updateMany({
        where: {
          courseOffering: { course: { program: { departmentId: targetDepartmentId } } },
          status: { not: 'LOCKED' },
        },
        data: {
          status: 'LOCKED',
          checksumSha256: sha256Hash,
          approvedBy: user.id,
        },
      }),
      prisma.programAttainmentRun.updateMany({
        where: {
          program: { departmentId: targetDepartmentId },
          status: { not: 'LOCKED' },
        },
        data: {
          status: 'LOCKED',
          checksumSha256: sha256Hash,
          approvedBy: user.id,
        },
      }),
      prisma.auditLog.create({
        data: {
          institutionId: department.institutionId,
          userId: user.id,
          action: 'LOCK_DEPARTMENT_ATTAINMENT',
          entityType: 'DEPARTMENT',
          entityId: targetDepartmentId,
          details: JSON.stringify({
            sha256Hash,
            lockedBy,
            lockedAt,
            summary,
          }),
        },
      }),
    ]);

    return NextResponse.json({
      locked: true,
      sha256Hash,
      lockedAt,
      lockedBy,
      summary,
    });
  } catch (error) {
    console.error('HOD Lock API error:', error);
    return NextResponse.json(
      { error: 'Failed to lock department attainment snapshot' },
      { status: 500 }
    );
  }
}
