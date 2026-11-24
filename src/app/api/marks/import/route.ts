import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isAuthorizedRole(session.role, 'FACULTY')) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to import marks' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { offeringId, assessmentId, records = [] } = body;

    if (!offeringId || !assessmentId || !records.length) {
      return NextResponse.json(
        { error: 'Offering ID, Assessment ID, and records array are required' },
        { status: 400 }
      );
    }

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        courseOffering: {
          include: {
            course: { include: { program: { include: { department: true } } } },
          },
        },
        questions: true,
      },
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });
    }

    if (assessment.status === 'LOCKED' && session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Cannot import marks: Assessment marks ledger is locked' },
        { status: 423 }
      );
    }

    // Fetch enrolled students
    const enrollments = await prisma.enrollment.findMany({
      where: { courseOfferingId: offeringId, status: 'ENROLLED' },
      include: { student: true },
    });

    const studentMap: Record<string, string> = {}; // rollNumber -> studentId
    enrollments.forEach((e) => {
      studentMap[e.student.rollNumber.trim().toUpperCase()] = e.student.id;
    });

    const questionMap: Record<string, { id: string; maxMarks: number }> = {}; // questionNumber -> question info
    assessment.questions.forEach((q) => {
      questionMap[q.questionNumber.trim().toUpperCase()] = { id: q.id, maxMarks: q.maxMarks };
    });

    const validMarks: Array<{ studentId: string; questionId: string; marksObtained: number; status: string }> = [];
    const errors: string[] = [];

    for (const rec of records) {
      const roll = (rec.rollNumber || '').trim().toUpperCase();
      const studentId = studentMap[roll];

      if (!studentId) {
        errors.push(`Student with Roll Number "${roll}" is not enrolled in this course offering.`);
        continue;
      }

      const isAbsent = rec.status === 'ABSENT' || rec.isAbsent === true;
      const marksObj = rec.marks || {};

      for (const [qNum, markVal] of Object.entries(marksObj)) {
        const qKey = qNum.trim().toUpperCase();
        const qInfo = questionMap[qKey];

        if (!qInfo) {
          errors.push(`Question "${qNum}" does not exist in assessment blueprint.`);
          continue;
        }

        const score = Number(markVal);
        if (isNaN(score) || score < 0) {
          errors.push(`Invalid score for ${roll} on ${qNum}: score cannot be negative or NaN.`);
          continue;
        }

        if (score > qInfo.maxMarks) {
          errors.push(
            `Score for ${roll} on ${qNum} (${score}) exceeds question ceiling (${qInfo.maxMarks}).`
          );
          continue;
        }

        validMarks.push({
          studentId,
          questionId: qInfo.id,
          marksObtained: isAbsent ? 0 : score,
          status: isAbsent ? 'ABSENT' : 'PRESENT',
        });
      }
    }

    if (validMarks.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid marks could be processed from the import file',
          validationErrors: errors,
        },
        { status: 400 }
      );
    }

    // Atomic batch upsert
    await prisma.$transaction(async (tx) => {
      for (const m of validMarks) {
        await tx.studentMark.upsert({
          where: {
            questionId_studentId: {
              questionId: m.questionId,
              studentId: m.studentId,
            },
          },
          update: {
            marksObtained: m.marksObtained,
            status: m.status,
          },
          create: {
            courseOfferingId: offeringId,
            questionId: m.questionId,
            studentId: m.studentId,
            marksObtained: m.marksObtained,
            status: m.status,
          },
        });
      }
    });

    await logAuditEvent({
      institutionId: assessment.courseOffering.course.program.department.institutionId,
      userId: session.userId,
      action: 'BATCH_IMPORT_MARKS',
      entityType: 'ASSESSMENT',
      entityId: assessmentId,
      details: {
        courseCode: assessment.courseOffering.course.code,
        assessmentCode: assessment.code,
        importedEntriesCount: validMarks.length,
        errorsCount: errors.length,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: `Successfully imported marks for ${validMarks.length} entries.`,
      importedCount: validMarks.length,
      errorsCount: errors.length,
      errors: errors.slice(0, 10), // return top 10 warnings
    });
  } catch (error) {
    console.error('Batch import marks error:', error);
    return NextResponse.json(
      { error: 'Failed to process batch marks import' },
      { status: 500 }
    );
  }
}
