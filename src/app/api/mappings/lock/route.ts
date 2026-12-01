import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only HOD and SUPER_ADMIN have authority to lock or unlock the articulation matrix
    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json(
        {
          error:
            'Forbidden: Only the Head of Department (HOD) or Super Admin can approve and lock the articulation matrix',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { courseId, action, reason } = body;

    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    if (!action || (action !== 'LOCK' && action !== 'UNLOCK')) {
      return NextResponse.json(
        { error: 'Action must be either "LOCK" or "UNLOCK"' },
        { status: 400 }
      );
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        program: {
          select: {
            id: true,
            code: true,
            department: { select: { id: true, name: true, institutionId: true } },
          },
        },
        courseOutcomes: true,
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // If HOD, verify department match
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only lock/unlock matrices for courses in your department' },
        { status: 403 }
      );
    }

    if (action === 'LOCK') {
      if (course.courseOutcomes.length === 0) {
        return NextResponse.json(
          { error: 'Cannot lock an empty matrix: Course has no Course Outcomes defined' },
          { status: 400 }
        );
      }

      // Check if mappings exist
      const coIds = course.courseOutcomes.map((c) => c.id);
      const mappingsCount = await prisma.coPoMapping.count({
        where: { courseOutcomeId: { in: coIds } },
      });

      if (mappingsCount === 0) {
        return NextResponse.json(
          { error: 'Cannot lock matrix: At least one CO-PO mapping must be configured before formal locking' },
          { status: 400 }
        );
      }

      // Update outcomes to LOCKED
      await prisma.courseOutcome.updateMany({
        where: { courseId, status: { in: ['APPROVED', 'ACTIVE', 'SUBMITTED', 'DRAFT'] } },
        data: { status: 'LOCKED' },
      });

      await logAuditEvent({
        institutionId: course.program.department.institutionId,
        userId: session.userId,
        action: 'LOCK_MAPPING_MATRIX',
        entityType: 'COURSE',
        entityId: course.id,
        details: {
          courseCode: course.code,
          reason: reason || 'Formally approved and locked by academic authority for NBA compliance',
          lockedByRole: session.role,
        },
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      });

      return NextResponse.json({
        success: true,
        isLocked: true,
        message: `Course articulation matrix for ${course.code} has been formally approved and LOCKED.`,
      });
    } else {
      // UNLOCK
      // Transition LOCKED outcomes back to APPROVED
      await prisma.courseOutcome.updateMany({
        where: { courseId, status: 'LOCKED' },
        data: { status: 'APPROVED' },
      });

      await logAuditEvent({
        institutionId: course.program.department.institutionId,
        userId: session.userId,
        action: 'UNLOCK_MAPPING_MATRIX',
        entityType: 'COURSE',
        entityId: course.id,
        details: {
          courseCode: course.code,
          reason: reason || 'Unlocked by academic authority for curriculum revision',
          unlockedByRole: session.role,
        },
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      });

      return NextResponse.json({
        success: true,
        isLocked: false,
        message: `Course articulation matrix for ${course.code} has been UNLOCKED for revision.`,
      });
    }
  } catch (error) {
    console.error('Lock/unlock error:', error);
    return NextResponse.json(
      { error: 'Failed to update articulation matrix lock state' },
      { status: 500 }
    );
  }
}
