import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

function isEndTermAssessment(code: string, type: string): boolean {
  const c = (code || '').toUpperCase();
  const t = (type || '').toUpperCase();
  return c.startsWith('ETE') || c.startsWith('SEE') || t === 'ETE' || t === 'SEE';
}

interface OmrAnswerInput {
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin && user.role !== 'FACULTY') {
      return NextResponse.json(
        { error: 'Forbidden: OMR evaluation & marks sync is restricted to Course Faculty.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const offeringId = typeof body?.offeringId === 'string' ? body.offeringId.trim() : '';
    const assessmentId = typeof body?.assessmentId === 'string' ? body.assessmentId.trim() : '';
    const studentId = typeof body?.studentId === 'string' ? body.studentId.trim() : '';
    const rawAnswers: unknown[] = Array.isArray(body?.answers) ? body.answers : [];

    if (!offeringId || !assessmentId || !studentId || rawAnswers.length === 0) {
      return NextResponse.json(
        { error: 'offeringId, assessmentId, studentId, and answers are required.' },
        { status: 400 }
      );
    }

    const offering = await prisma.courseOffering.findUnique({
      where: { id: offeringId },
      include: {
        course: {
          include: {
            program: { include: { department: true } },
            courseOutcomes: {
              where: { status: { not: 'ARCHIVED' } },
              orderBy: { code: 'asc' },
            },
          },
        },
        enrollments: {
          where: { studentId, status: 'ENROLLED' },
          include: {
            student: { select: { id: true, rollNumber: true, fullName: true } },
          },
        },
      },
    });

    if (!offering) {
      return NextResponse.json({ error: 'Course offering not found.' }, { status: 404 });
    }

    if (!isAdmin) {
      const deptId = offering.course.program.department.id;
      const ownsOffering = offering.facultyId === user.id;
      const sameDept = Boolean(user.departmentId && deptId === user.departmentId);
      if (!ownsOffering && !sameDept) {
        return NextResponse.json(
          { error: 'Forbidden: You do not have access to this course offering.' },
          { status: 403 }
        );
      }
    }

    if (offering.enrollments.length === 0) {
      return NextResponse.json(
        { error: 'Student is not enrolled in this course section.' },
        { status: 400 }
      );
    }

    const assessment = await prisma.assessment.findFirst({
      where: { id: assessmentId, courseOfferingId: offeringId },
      include: {
        questions: {
          include: { courseOutcome: { select: { id: true, code: true } } },
          orderBy: { questionNumber: 'asc' },
        },
      },
    });

    if (!assessment) {
      return NextResponse.json(
        { error: 'Assessment not found for this course offering.' },
        { status: 404 }
      );
    }

    const questionMap = new Map(assessment.questions.map((q) => [q.id, q]));
    const answerMap = new Map<string, 'A' | 'B' | 'C' | 'D' | null>();
    const overrideKeyMap = new Map<string, string>();
    for (const item of rawAnswers) {
      if (!item || typeof item !== 'object') continue;
      const a = item as OmrAnswerInput & { correctOption?: string | null };
      if (typeof a.questionId === 'string' && questionMap.has(a.questionId)) {
        const opt =
          a.selectedOption === 'A' ||
          a.selectedOption === 'B' ||
          a.selectedOption === 'C' ||
          a.selectedOption === 'D'
            ? a.selectedOption
            : null;
        answerMap.set(a.questionId, opt);
        if (
          a.correctOption === 'A' ||
          a.correctOption === 'B' ||
          a.correctOption === 'C' ||
          a.correctOption === 'D'
        ) {
          overrideKeyMap.set(a.questionId, a.correctOption);
        }
      }
    }

    let totalScored = 0;
    let totalMax = 0;
    const coBreakdownMap = new Map<string, { coCode: string; earned: number; max: number }>();

    const evaluatedRows = assessment.questions.map((q) => {
      const selectedOption = answerMap.get(q.id) ?? null;
      const answerKey = (overrideKeyMap.get(q.id) || q.correctOption || 'A').toUpperCase();
      const isCorrect = selectedOption !== null && selectedOption === answerKey;
      const marksAwarded = isCorrect ? q.maxMarks : 0;

      totalScored += marksAwarded;
      totalMax += q.maxMarks;

      const coCode = q.courseOutcome.code;
      const prev = coBreakdownMap.get(coCode) || { coCode, earned: 0, max: 0 };
      coBreakdownMap.set(coCode, {
        coCode,
        earned: prev.earned + marksAwarded,
        max: prev.max + q.maxMarks,
      });

      return {
        questionId: q.id,
        questionNumber: q.questionNumber,
        coCode,
        selectedOption,
        answerKey,
        isCorrect,
        marksAwarded,
        maxMarks: q.maxMarks,
      };
    });

    const coResults = await prisma.$transaction(async (tx) => {
      for (const row of evaluatedRows) {
        await tx.studentMark.upsert({
          where: {
            questionId_studentId: {
              questionId: row.questionId,
              studentId,
            },
          },
          update: {
            marksObtained: row.marksAwarded,
            status: 'PRESENT',
          },
          create: {
            courseOfferingId: offeringId,
            questionId: row.questionId,
            studentId,
            marksObtained: row.marksAwarded,
            status: 'PRESENT',
          },
        });
      }

      // Recalculate live Direct CO Attainment across all assessments of this offering
      const allAssessments = await tx.assessment.findMany({
        where: { courseOfferingId: offeringId },
        include: {
          questions: {
            include: {
              studentMarks: {
                where: { status: 'PRESENT' },
                select: { studentId: true, marksObtained: true },
              },
            },
          },
        },
      });

      const latestRun = await tx.attainmentRun.findFirst({
        where: { courseOfferingId: offeringId },
        orderBy: { createdAt: 'desc' },
      });

      const computedCoResults = offering.course.courseOutcomes.map((co) => {
        const coQuestions = allAssessments.flatMap((a) =>
          a.questions
            .filter((q) => q.courseOutcomeId === co.id)
            .map((q) => ({ ...q, isSee: isEndTermAssessment(a.code, a.type) }))
        );

        const studentTotals = new Map<string, { scored: number; max: number }>();
        const cieTotals = new Map<string, { scored: number; max: number }>();
        const seeTotals = new Map<string, { scored: number; max: number }>();

        for (const q of coQuestions) {
          for (const m of q.studentMarks) {
            const cur = studentTotals.get(m.studentId) || { scored: 0, max: 0 };
            studentTotals.set(m.studentId, {
              scored: cur.scored + m.marksObtained,
              max: cur.max + q.maxMarks,
            });
            const targetMap = q.isSee ? seeTotals : cieTotals;
            const sub = targetMap.get(m.studentId) || { scored: 0, max: 0 };
            targetMap.set(m.studentId, {
              scored: sub.scored + m.marksObtained,
              max: sub.max + q.maxMarks,
            });
          }
        }

        const calcPassPct = (map: Map<string, { scored: number; max: number }>): number | null => {
          if (map.size === 0) return null;
          let passed = 0;
          for (const v of map.values()) {
            if (v.max > 0 && (v.scored / v.max) * 100 >= 60) passed += 1;
          }
          return Number(((passed / map.size) * 100).toFixed(1));
        };

        const directPercent = calcPassPct(studentTotals) ?? 0;
        const directAttainment = Number(((directPercent / 100) * 3.0).toFixed(2));
        const finalPercent = (directAttainment / 3.0) * 100;
        const attainmentLevel =
          finalPercent >= 70 ? 3 : finalPercent >= 60 ? 2 : finalPercent >= 50 ? 1 : 0;

        return {
          coId: co.id,
          coCode: co.code,
          assessedStudents: studentTotals.size,
          directPercent,
          directAttainment,
          indirectAttainment: null,
          finalAttainment: directAttainment,
          attainmentLevel,
          cieAttainmentPercent: calcPassPct(cieTotals),
          seeAttainmentPercent: calcPassPct(seeTotals),
        };
      });

      const overallScore =
        computedCoResults.length > 0
          ? Number(
              (
                computedCoResults.reduce((s, r) => s + r.finalAttainment, 0) /
                computedCoResults.length
              ).toFixed(2)
            )
          : 0;

      const payloadString = JSON.stringify({ coResults: computedCoResults });

      if (latestRun && latestRun.status !== 'LOCKED') {
        await tx.attainmentRun.update({
          where: { id: latestRun.id },
          data: { resultsPayload: payloadString, overallScore },
        });
      } else {
        await tx.attainmentRun.create({
          data: {
            courseOfferingId: offeringId,
            academicYear: offering.academicYear,
            resultsPayload: payloadString,
            directWeightage: 0.8,
            indirectWeightage: 0.2,
            overallScore,
            status: 'PREVIEW',
          },
        });
      }

      await tx.auditLog.create({
        data: {
          institutionId: offering.course.program.department.institutionId,
          userId: user.id,
          action: 'OMR_SCAN_EVALUATE',
          entityType: 'ASSESSMENT',
          entityId: assessment.id,
          details: JSON.stringify({
            courseCode: offering.course.code,
            section: offering.section,
            studentRoll: offering.enrollments[0].student.rollNumber,
            totalScored,
            totalMax,
          }),
        },
      });

      return computedCoResults;
    });

    return NextResponse.json({
      success: true,
      totalScored,
      totalMax,
      evaluatedRows,
      coBreakdown: Array.from(coBreakdownMap.values()),
      coResults,
    });
  } catch (error) {
    console.error('POST /api/omr/evaluate error:', error);
    return NextResponse.json(
      { error: 'Failed to evaluate OMR sheet and sync CO attainment.' },
      { status: 500 }
    );
  }
}
