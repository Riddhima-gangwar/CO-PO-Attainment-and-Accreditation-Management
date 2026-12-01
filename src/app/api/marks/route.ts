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
    const offeringId = searchParams.get('offeringId');
    const assessmentId = searchParams.get('assessmentId');

    // If offeringId and assessmentId provided, return full marks ledger with analytics
    if (offeringId && assessmentId) {
      const assessment = await prisma.assessment.findUnique({
        where: { id: assessmentId },
        include: {
          courseOffering: {
            include: {
              course: {
                select: { id: true, code: true, name: true, semester: true, credits: true },
              },
              faculty: { select: { id: true, fullName: true, email: true } },
            },
          },
          questions: {
            include: {
              courseOutcome: {
                select: { id: true, code: true, bloomLevel: true, description: true },
              },
            },
            orderBy: { questionNumber: 'asc' },
          },
        },
      });

      if (!assessment) {
        return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });
      }

      // Fetch enrolled students
      const enrollments = await prisma.enrollment.findMany({
        where: { courseOfferingId: offeringId, status: 'ENROLLED' },
        include: {
          student: {
            select: {
              id: true,
              rollNumber: true,
              registerNumber: true,
              fullName: true,
              email: true,
            },
          },
        },
        orderBy: { student: { rollNumber: 'asc' } },
      });

      const students = enrollments.map((e) => e.student);

      // Fetch marks for these questions
      const questionIds = assessment.questions.map((q) => q.id);
      const studentMarks = await prisma.studentMark.findMany({
        where: {
          questionId: { in: questionIds },
          courseOfferingId: offeringId,
        },
      });

      // Construct map: marksMap[studentId][questionId] = { marksObtained, status }
      const marksMap: Record<string, Record<string, { marksObtained: number; status: string }>> = {};
      students.forEach((s) => {
        marksMap[s.id] = {};
        assessment.questions.forEach((q) => {
          marksMap[s.id][q.id] = { marksObtained: 0, status: 'PRESENT' };
        });
      });

      studentMarks.forEach((m) => {
        if (marksMap[m.studentId]) {
          marksMap[m.studentId][m.questionId] = {
            marksObtained: m.marksObtained,
            status: m.status,
          };
        }
      });

      // Calculate class performance analytics
      let totalScoreSum = 0;
      let evaluatedStudentsCount = 0;
      let highestScore = 0;
      let lowestScore = assessment.maxMarks;
      let presentCount = 0;
      let absentCount = 0;
      let passCount = 0;

      students.forEach((s) => {
        let studentTotal = 0;
        let isPresent = true;

        assessment.questions.forEach((q) => {
          const markCell = marksMap[s.id]?.[q.id];
          if (markCell) {
            if (markCell.status === 'ABSENT') {
              isPresent = false;
            } else {
              studentTotal += markCell.marksObtained;
            }
          }
        });

        if (isPresent) {
          presentCount++;
          totalScoreSum += studentTotal;
          evaluatedStudentsCount++;
          if (studentTotal > highestScore) highestScore = studentTotal;
          if (studentTotal < lowestScore) lowestScore = studentTotal;
          // Benchmark 50% pass
          if (studentTotal >= assessment.maxMarks * 0.5) {
            passCount++;
          }
        } else {
          absentCount++;
        }
      });

      const averageScore =
        evaluatedStudentsCount > 0 ? parseFloat((totalScoreSum / evaluatedStudentsCount).toFixed(2)) : 0;
      const passPercentage =
        evaluatedStudentsCount > 0 ? Math.round((passCount / evaluatedStudentsCount) * 100) : 0;

      const isLocked =
        assessment.status === 'LOCKED' || assessment.courseOffering.status === 'MARKS_LOCKED';

      return NextResponse.json({
        assessment,
        questions: assessment.questions,
        students,
        marksMap,
        isLocked,
        analytics: {
          totalStudents: students.length,
          presentCount,
          absentCount,
          averageScore,
          highestScore,
          lowestScore: evaluatedStudentsCount > 0 ? lowestScore : 0,
          passCount,
          passPercentage,
          totalMaxMarks: assessment.maxMarks,
        },
      });
    }

    // Default: Return list of offerings and assessments for dropdown selection
    const whereOfferings: any = {};
    if (session.role === 'HOD' && session.departmentId) {
      whereOfferings.course = {
        program: { departmentId: session.departmentId },
      };
    }

    const offerings = await prisma.courseOffering.findMany({
      where: whereOfferings,
      include: {
        course: { select: { id: true, code: true, name: true, semester: true } },
        faculty: { select: { id: true, fullName: true, email: true } },
        assessments: {
          select: {
            id: true,
            code: true,
            name: true,
            maxMarks: true,
            type: true,
            status: true,
            weightage: true,
          },
        },
        _count: {
          select: { enrollments: true, studentMarks: true },
        },
      },
      orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }],
    });

    return NextResponse.json({ offerings });
  } catch (error) {
    console.error('Fetch marks ledger error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve student marks ledger' },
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
            'Forbidden: Accreditation coordinators have read-only inspection access to marks records',
        },
        { status: 403 }
      );
    }

    if (!isAuthorizedRole(session.role, 'FACULTY')) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to update marks' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { offeringId, assessmentId, marks = [] } = body;

    if (!offeringId || !marks.length) {
      return NextResponse.json(
        { error: 'Offering ID and marks payload are required' },
        { status: 400 }
      );
    }

    const offering = await prisma.courseOffering.findUnique({
      where: { id: offeringId },
      include: {
        course: { include: { program: { include: { department: true } } } },
      },
    });

    if (!offering) {
      return NextResponse.json({ error: 'Offering not found' }, { status: 404 });
    }

    // Department match check for HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      offering.course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only record marks for courses in your department' },
        { status: 403 }
      );
    }

    // Check if assessment is locked
    if (assessmentId) {
      const assessment = await prisma.assessment.findUnique({
        where: { id: assessmentId },
      });
      if (assessment?.status === 'LOCKED' && session.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          {
            error:
              'This assessment marks ledger is formally approved and locked. Modifications require HOD or Super Admin approval.',
          },
          { status: 423 }
        );
      }
    }

    // Fetch questions to validate maxMarks
    const questionIds = Array.from(new Set(marks.map((m: any) => m.questionId)));
    const questions = await prisma.assessmentQuestion.findMany({
      where: { id: { in: questionIds as string[] } },
    });

    const questionMaxMarksMap: Record<string, number> = {};
    questions.forEach((q) => {
      questionMaxMarksMap[q.id] = q.maxMarks;
    });

    // Validate marks ceilings
    for (const item of marks) {
      const maxAllowed = questionMaxMarksMap[item.questionId];
      const obtained = Number(item.marksObtained);
      if (isNaN(obtained) || obtained < 0) {
        return NextResponse.json(
          { error: `Invalid mark value (${item.marksObtained}). Marks cannot be negative.` },
          { status: 400 }
        );
      }
      if (maxAllowed !== undefined && obtained > maxAllowed) {
        return NextResponse.json(
          {
            error: `Marks obtained (${obtained}) exceeds question maximum mark ceiling (${maxAllowed})`,
          },
          { status: 400 }
        );
      }
    }

    // Execute atomic upsert transaction
    await prisma.$transaction(async (tx) => {
      for (const item of marks) {
        const { questionId, studentId, marksObtained, status = 'PRESENT' } = item;

        await tx.studentMark.upsert({
          where: {
            questionId_studentId: {
              questionId,
              studentId,
            },
          },
          update: {
            marksObtained: status === 'ABSENT' ? 0 : Number(marksObtained) || 0,
            status,
          },
          create: {
            courseOfferingId: offeringId,
            questionId,
            studentId,
            marksObtained: status === 'ABSENT' ? 0 : Number(marksObtained) || 0,
            status,
          },
        });
      }
    });

    await logAuditEvent({
      institutionId: offering.course.program.department.institutionId,
      userId: session.userId,
      action: 'UPDATE_STUDENT_MARKS',
      entityType: 'COURSE_OFFERING',
      entityId: offering.id,
      details: {
        courseCode: offering.course.code,
        academicYear: offering.academicYear,
        assessmentId: assessmentId || null,
        updatedEntriesCount: marks.length,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: `Successfully saved marks for ${marks.length} question entries`,
    });
  } catch (error) {
    console.error('Save marks error:', error);
    return NextResponse.json(
      { error: 'Failed to persist student marks ledger' },
      { status: 500 }
    );
  }
}
