import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const assessment = await prisma.assessment.findUnique({
      where: { id },
      include: {
        courseOffering: {
          include: {
            course: {
              include: {
                program: { select: { id: true, code: true, name: true, department: true } },
                courseOutcomes: { where: { status: { not: 'ARCHIVED' } } },
              },
            },
            faculty: { select: { id: true, fullName: true, email: true } },
            enrollments: {
              include: {
                student: {
                  select: { id: true, rollNumber: true, registerNumber: true, fullName: true },
                },
              },
            },
          },
        },
        questions: {
          include: {
            courseOutcome: true,
            _count: { select: { studentMarks: true } },
          },
          orderBy: { questionNumber: 'asc' },
        },
      },
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });
    }

    return NextResponse.json({ assessment });
  } catch (error) {
    console.error('Fetch assessment error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve assessment details' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isAuthorizedRole(session.role, 'FACULTY')) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to modify assessment' },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const existing = await prisma.assessment.findUnique({
      where: { id },
      include: {
        courseOffering: {
          include: {
            course: { include: { program: { include: { department: true } } } },
          },
        },
        questions: {
          include: { _count: { select: { studentMarks: true } } },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });
    }

    if (existing.status === 'LOCKED' && session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        {
          error:
            'This assessment is formally locked by the academic authority. Modifying it requires unlocking by HOD or Super Admin.',
        },
        { status: 423 }
      );
    }

    const body = await req.json();
    const { name, maxMarks, weightage, examDate, questions } = body;

    const updated = await prisma.$transaction(async (tx) => {
      const updateData: any = {};
      if (name) updateData.name = name.trim();
      if (maxMarks !== undefined) updateData.maxMarks = Number(maxMarks);
      if (weightage !== undefined) updateData.weightage = Number(weightage);
      if (examDate !== undefined) updateData.examDate = examDate ? new Date(examDate) : null;

      const assessment = await tx.assessment.update({
        where: { id },
        data: updateData,
      });

      // If questions are provided, update or replace question items safely
      if (Array.isArray(questions)) {
        // Check if existing questions already have student marks
        const hasMarks = existing.questions.some((q) => q._count.studentMarks > 0);
        if (!hasMarks) {
          // Safe to replace questions
          await tx.assessmentQuestion.deleteMany({ where: { assessmentId: id } });
          for (const q of questions) {
            if (q.questionNumber && q.maxMarks && q.courseOutcomeId) {
              await tx.assessmentQuestion.create({
                data: {
                  assessmentId: id,
                  questionNumber: q.questionNumber.trim(),
                  maxMarks: Number(q.maxMarks),
                  courseOutcomeId: q.courseOutcomeId,
                  bloomLevel: q.bloomLevel || null,
                  description: q.description?.trim() || null,
                },
              });
            }
          }
        }
      }

      return assessment;
    });

    await logAuditEvent({
      institutionId: existing.courseOffering.course.program.department.institutionId,
      userId: session.userId,
      action: 'UPDATE_ASSESSMENT',
      entityType: 'ASSESSMENT',
      entityId: id,
      details: { code: existing.code, name: updated.name },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ assessment: updated });
  } catch (error) {
    console.error('Update assessment error:', error);
    return NextResponse.json(
      { error: 'Failed to update assessment' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isAuthorizedRole(session.role, 'HOD')) {
      return NextResponse.json(
        { error: 'Forbidden: Only HOD or Super Admin can delete assessment blueprints' },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const assessment = await prisma.assessment.findUnique({
      where: { id },
      include: {
        courseOffering: {
          include: {
            course: { include: { program: { include: { department: true } } } },
          },
        },
        questions: {
          include: {
            _count: { select: { studentMarks: true } },
          },
        },
      },
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });
    }

    // Check if any student marks are recorded for this assessment
    const totalMarksRecorded = assessment.questions.reduce(
      (sum, q) => sum + q._count.studentMarks,
      0
    );

    if (totalMarksRecorded > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete assessment "${assessment.code}": ${totalMarksRecorded} student mark entries exist. Historical accreditation records must be preserved.`,
        },
        { status: 409 }
      );
    }

    // Safe deletion since no student marks exist
    await prisma.$transaction(async (tx) => {
      await tx.assessmentQuestion.deleteMany({ where: { assessmentId: id } });
      await tx.assessment.delete({ where: { id } });
    });

    await logAuditEvent({
      institutionId: assessment.courseOffering.course.program.department.institutionId,
      userId: session.userId,
      action: 'DELETE_ASSESSMENT',
      entityType: 'ASSESSMENT',
      entityId: id,
      details: { code: assessment.code, name: assessment.name },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: `Assessment ${assessment.code} successfully deleted`,
    });
  } catch (error) {
    console.error('Delete assessment error:', error);
    return NextResponse.json(
      { error: 'Failed to delete assessment' },
      { status: 500 }
    );
  }
}
