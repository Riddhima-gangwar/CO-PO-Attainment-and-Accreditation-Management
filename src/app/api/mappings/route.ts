import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');

    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    // 1. Fetch course details
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        program: {
          select: {
            id: true,
            code: true,
            name: true,
            department: { select: { id: true, name: true, code: true, institutionId: true } },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Role-based department check for HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only access courses within your department' },
        { status: 403 }
      );
    }

    // 2. Fetch Course Outcomes for this course
    const courseOutcomes = await prisma.courseOutcome.findMany({
      where: { courseId, status: { not: 'ARCHIVED' } },
      orderBy: { code: 'asc' },
    });

    // 3. Fetch Program Outcomes (POs 1–12) for this program
    const programOutcomes = await prisma.programOutcome.findMany({
      where: { programId: course.programId, status: 'ACTIVE' },
      orderBy: { code: 'asc' },
    });

    // Sort POs numerically PO1 .. PO12
    programOutcomes.sort((a, b) => {
      const numA = parseInt(a.code.replace('PO', ''), 10) || 0;
      const numB = parseInt(b.code.replace('PO', ''), 10) || 0;
      return numA - numB;
    });

    // 4. Fetch Program Specific Outcomes (PSOs)
    const programSpecificOutcomes = await prisma.programSpecificOutcome.findMany({
      where: { programId: course.programId, status: 'ACTIVE' },
      orderBy: { code: 'asc' },
    });

    // Sort PSOs numerically PSO1 .. PSOn
    programSpecificOutcomes.sort((a, b) => {
      const numA = parseInt(a.code.replace('PSO', ''), 10) || 0;
      const numB = parseInt(b.code.replace('PSO', ''), 10) || 0;
      return numA - numB;
    });

    // 5. Fetch existing CO-PO mappings
    const coIds = courseOutcomes.map((co) => co.id);
    const copoMappings = await prisma.coPoMapping.findMany({
      where: { courseOutcomeId: { in: coIds } },
    });

    // 6. Fetch existing CO-PSO mappings
    const copsoMappings = await prisma.coPsoMapping.findMany({
      where: { courseOutcomeId: { in: coIds } },
    });

    // 7. Check if Matrix is Formally Locked
    // Check latest audit event for this course matrix
    const latestLockEvent = await prisma.auditLog.findFirst({
      where: {
        entityType: 'COURSE',
        entityId: courseId,
        action: { in: ['LOCK_MAPPING_MATRIX', 'UNLOCK_MAPPING_MATRIX'] },
      },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { fullName: true, role: true } } },
    });

    const allCosLocked =
      courseOutcomes.length > 0 &&
      courseOutcomes.every((co) => co.status === 'LOCKED');

    const isLocked =
      latestLockEvent?.action === 'LOCK_MAPPING_MATRIX' ||
      allCosLocked ||
      course.status === 'ARCHIVED';

    const lockInfo = {
      isLocked,
      lockedBy: latestLockEvent?.user?.fullName || null,
      lockedAt: latestLockEvent?.createdAt?.toISOString() || null,
      reason: latestLockEvent?.details || null,
    };

    return NextResponse.json({
      course,
      courseOutcomes,
      programOutcomes,
      programSpecificOutcomes,
      copoMappings,
      copsoMappings,
      isLocked,
      lockInfo,
    });
  } catch (error) {
    console.error('Fetch mappings error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve CO-PO mapping matrix' },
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

    // Role Capabilities
    if (session.role === 'AUDITOR') {
      return NextResponse.json(
        { error: 'Forbidden: Auditor role has strictly read-only inspection access' },
        { status: 403 }
      );
    }

    if (
      session.role === 'ACCREDITATION_COORDINATOR' ||
      session.role === 'PROGRAM_COORDINATOR'
    ) {
      return NextResponse.json(
        {
          error:
            'Forbidden: Accreditation coordinators have read-only inspection access to articulation matrices',
        },
        { status: 403 }
      );
    }

    if (!isAuthorizedRole(session.role, 'FACULTY')) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to update mappings' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { courseId, copo = [], copso = [] } = body;

    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        program: { include: { department: true } },
        courseOutcomes: true,
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Department match check for HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only edit matrices for courses in your department' },
        { status: 403 }
      );
    }

    // Faculty department / assignment check
    if (session.role === 'FACULTY' && session.departmentId) {
      if (course.program.department.id !== session.departmentId) {
        // Check if assigned in course offering
        const isAssigned = await prisma.courseOffering.findFirst({
          where: { courseId, facultyId: session.userId },
        });
        if (!isAssigned) {
          return NextResponse.json(
            { error: 'Forbidden: You are not assigned to instruct or configure this course' },
            { status: 403 }
          );
        }
      }
    }

    // Check if matrix is locked
    const latestLockEvent = await prisma.auditLog.findFirst({
      where: {
        entityType: 'COURSE',
        entityId: courseId,
        action: { in: ['LOCK_MAPPING_MATRIX', 'UNLOCK_MAPPING_MATRIX'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    const isMatrixLocked =
      latestLockEvent?.action === 'LOCK_MAPPING_MATRIX' ||
      course.status === 'ARCHIVED';

    if (isMatrixLocked && session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        {
          error:
            'This course articulation matrix is formally approved and locked. Modifications require HOD or Super Admin approval to unlock.',
        },
        { status: 423 }
      );
    }

    // Validate correlation levels (0, 1, 2, 3)
    for (const item of [...copo, ...copso]) {
      const lvl = Number(item.correlationLevel);
      if (isNaN(lvl) || lvl < 0 || lvl > 3) {
        return NextResponse.json(
          { error: `Invalid correlation level ${item.correlationLevel}. Must be 0, 1, 2, or 3.` },
          { status: 400 }
        );
      }
    }

    // Execute atomic save for all mappings
    await prisma.$transaction(async (tx) => {
      // 1. Process CO-PO mappings
      for (const item of copo) {
        const { courseOutcomeId, programOutcomeId, correlationLevel, justification } = item;
        const level = Number(correlationLevel) || 0;

        if (level > 0) {
          await tx.coPoMapping.upsert({
            where: {
              courseOutcomeId_programOutcomeId: {
                courseOutcomeId,
                programOutcomeId,
              },
            },
            update: {
              correlationLevel: level,
              justification: justification?.trim() || null,
            },
            create: {
              courseOutcomeId,
              programOutcomeId,
              correlationLevel: level,
              justification: justification?.trim() || null,
            },
          });
        } else {
          // If level is 0, remove mapping record
          await tx.coPoMapping.deleteMany({
            where: {
              courseOutcomeId,
              programOutcomeId,
            },
          });
        }
      }

      // 2. Process CO-PSO mappings
      for (const item of copso) {
        const { courseOutcomeId, programSpecificOutcomeId, correlationLevel, justification } = item;
        const level = Number(correlationLevel) || 0;

        if (level > 0) {
          await tx.coPsoMapping.upsert({
            where: {
              courseOutcomeId_programSpecificOutcomeId: {
                courseOutcomeId,
                programSpecificOutcomeId,
              },
            },
            update: {
              correlationLevel: level,
              justification: justification?.trim() || null,
            },
            create: {
              courseOutcomeId,
              programSpecificOutcomeId,
              correlationLevel: level,
              justification: justification?.trim() || null,
            },
          });
        } else {
          // If level is 0, remove mapping record
          await tx.coPsoMapping.deleteMany({
            where: {
              courseOutcomeId,
              programSpecificOutcomeId,
            },
          });
        }
      }
    });

    await logAuditEvent({
      institutionId: course.program.department.institutionId,
      userId: session.userId,
      action: 'UPDATE_CO_PO_MAPPING',
      entityType: 'COURSE',
      entityId: course.id,
      details: {
        courseCode: course.code,
        mappedCopoCount: copo.length,
        mappedCopsoCount: copso.length,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: 'CO-PO & CO-PSO Articulation Matrix successfully saved and verified',
    });
  } catch (error) {
    console.error('Save mappings error:', error);
    return NextResponse.json(
      { error: 'Failed to persist CO-PO mapping matrix' },
      { status: 500 }
    );
  }
}
