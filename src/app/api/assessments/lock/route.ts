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

    // Only HOD and SUPER_ADMIN have authority to lock or unlock assessments
    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json(
        {
          error:
            'Forbidden: Only the Head of Department (HOD) or Super Admin can formally approve and lock assessment marks',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { assessmentId, action, reason } = body;

    if (!assessmentId) {
      return NextResponse.json({ error: 'Assessment ID is required' }, { status: 400 });
    }

    if (!action || (action !== 'LOCK' && action !== 'UNLOCK')) {
      return NextResponse.json(
        { error: 'Action must be either "LOCK" or "UNLOCK"' },
        { status: 400 }
      );
    }

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        courseOffering: {
          include: {
            course: {
              include: { program: { include: { department: true } } },
            },
          },
        },
        questions: {
          include: { _count: { select: { studentMarks: true } } },
        },
      },
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });
    }

    // If HOD, verify department match
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      assessment.courseOffering.course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        {
          error:
            'Forbidden: You can only lock/unlock assessments for courses in your department',
        },
        { status: 403 }
      );
    }

    if (action === 'LOCK') {
      const totalMarksRecorded = assessment.questions.reduce(
        (sum, q) => sum + q._count.studentMarks,
        0
      );

      if (totalMarksRecorded === 0) {
        return NextResponse.json(
          {
            error:
              'Cannot lock empty marks ledger: At least one student mark entry must be entered before formal locking.',
          },
          { status: 400 }
        );
      }

      const updated = await prisma.assessment.update({
        where: { id: assessmentId },
        data: { status: 'LOCKED' },
      });

      await logAuditEvent({
        institutionId: assessment.courseOffering.course.program.department.institutionId,
        userId: session.userId,
        action: 'LOCK_ASSESSMENT',
        entityType: 'ASSESSMENT',
        entityId: assessmentId,
        details: {
          code: assessment.code,
          name: assessment.name,
          courseCode: assessment.courseOffering.course.code,
          reason: reason || 'Formally approved and locked by academic authority',
          lockedByRole: session.role,
        },
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      });

      return NextResponse.json({
        success: true,
        isLocked: true,
        message: `Assessment ${assessment.code} has been formally approved and LOCKED.`,
      });
    } else {
      // UNLOCK
      const updated = await prisma.assessment.update({
        where: { id: assessmentId },
        data: { status: 'PUBLISHED' },
      });

      await logAuditEvent({
        institutionId: assessment.courseOffering.course.program.department.institutionId,
        userId: session.userId,
        action: 'UNLOCK_ASSESSMENT',
        entityType: 'ASSESSMENT',
        entityId: assessmentId,
        details: {
          code: assessment.code,
          name: assessment.name,
          courseCode: assessment.courseOffering.course.code,
          reason: reason || 'Unlocked by academic authority for marks revision',
          unlockedByRole: session.role,
        },
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      });

      return NextResponse.json({
        success: true,
        isLocked: false,
        message: `Assessment ${assessment.code} has been UNLOCKED for marks revision.`,
      });
    }
  } catch (error) {
    console.error('Lock/unlock assessment error:', error);
    return NextResponse.json(
      { error: 'Failed to update assessment lock status' },
      { status: 500 }
    );
  }
}
