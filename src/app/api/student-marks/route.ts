import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);
const READ_ONLY_ROLES = new Set(['AUDITOR', 'ACCREDITATION_COORDINATOR', 'PROGRAM_COORDINATOR']);

function toLpuLabel(code: string, type: string): string {
  const c = (code || '').toUpperCase().replace(/-/g, '');
  const t = (type || '').toUpperCase().replace(/-/g, '');
  if (c.startsWith('CA1') || c.startsWith('IA1') || t === 'CA1') return 'CA-1';
  if (c.startsWith('CA2') || c.startsWith('IA2') || t === 'CA2') return 'CA-2';
  if (c.startsWith('CA3') || c.startsWith('CAS') || t === 'CA3') return 'CA-3';
  if (c.startsWith('MTE') || t === 'MTE') return 'MTE';
  if (c.startsWith('ETE') || c.startsWith('SEE') || t === 'ETE' || t === 'SEE') return 'ETE';
  return code || type || 'CA-1';
}

function isEndTermAssessment(code: string, type: string): boolean {
  const c = (code || '').toUpperCase();
  const t = (type || '').toUpperCase();
  return c.startsWith('ETE') || c.startsWith('SEE') || t === 'ETE' || t === 'SEE';
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    const { searchParams } = new URL(req.url);
    const requestedOfferingId = searchParams.get('offeringId')?.trim() || null;
    const requestedAssessmentId = searchParams.get('assessmentId')?.trim() || null;
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;

    let targetDepartmentId: string | null = null;
    if (isAdmin) {
      if (requestedDepartmentId && requestedDepartmentId !== 'ALL') {
        targetDepartmentId = requestedDepartmentId;
      } else if (!requestedDepartmentId && user.departmentId) {
        targetDepartmentId = user.departmentId;
      }
    } else if (user.role === 'FACULTY') {
      targetDepartmentId = user.departmentId || null;
    } else {
      if (!user.departmentId) {
        return NextResponse.json(
          { error: 'No department assigned to this account.' },
          { status: 403 }
        );
      }
      targetDepartmentId = user.departmentId;
    }

    const offeringWhere: any = {
      status: { in: ['ACTIVE', 'MARKS_LOCKED', 'COMPLETED'] },
    };

    if (isAdmin) {
      if (targetDepartmentId) {
        offeringWhere.course = { program: { departmentId: targetDepartmentId } };
      }
    } else if (user.role === 'FACULTY') {
      offeringWhere.OR = [
        { facultyId: user.id },
        ...(targetDepartmentId
          ? [{ course: { program: { departmentId: targetDepartmentId } } }]
          : []),
      ];
    } else {
      offeringWhere.course = { program: { departmentId: targetDepartmentId } };
    }

    const rawOfferings = await prisma.courseOffering.findMany({
      where: offeringWhere,
      include: {
        course: { select: { id: true, code: true, name: true } },
        faculty: { select: { id: true, fullName: true } },
        _count: { select: { enrollments: true, assessments: true } },
      },
      orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }, { section: 'asc' }],
    });

    const offerings = rawOfferings.map((o) => ({
      id: o.id,
      courseCode: o.course.code,
      courseTitle: o.course.name,
      section: o.section,
      academicYear: o.academicYear,
      facultyName: o.faculty?.fullName || 'Unassigned',
    }));

    if (rawOfferings.length === 0) {
      return NextResponse.json({
        offerings: [],
        selectedOfferingId: null,
        assessments: [],
        selectedAssessmentId: null,
        students: [],
        summary: {
          enrolledCount: 0,
          gradedStudentsCount: 0,
          classAveragePercent: 0,
          passCount: 0,
          atRiskCount: 0,
        },
      });
    }

    let selectedOffering = requestedOfferingId
      ? rawOfferings.find((o) => o.id === requestedOfferingId) || null
      : rawOfferings.find((o) => o._count.assessments > 0 && o._count.enrollments > 0) ||
        rawOfferings.find((o) => o._count.assessments > 0) ||
        rawOfferings[0];

    if (requestedOfferingId && !selectedOffering) {
      const exists = await prisma.courseOffering.findUnique({
        where: { id: requestedOfferingId },
        select: { id: true },
      });
      if (exists) {
        return NextResponse.json(
          { error: 'Forbidden: Course offering is outside your access scope.' },
          { status: 403 }
        );
      }
      return NextResponse.json({ error: 'Course offering not found.' }, { status: 404 });
    }

    if (!selectedOffering) {
      selectedOffering = rawOfferings[0];
    }

    const [rawAssessments, enrollments] = await Promise.all([
      prisma.assessment.findMany({
        where: { courseOfferingId: selectedOffering.id },
        include: {
          questions: {
            include: {
              courseOutcome: { select: { id: true, code: true } },
            },
            orderBy: { questionNumber: 'asc' },
          },
        },
        orderBy: [{ createdAt: 'asc' }],
      }),
      prisma.enrollment.findMany({
        where: { courseOfferingId: selectedOffering.id, status: 'ENROLLED' },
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
      }),
    ]);

    const assessments = rawAssessments.map((a) => ({
      id: a.id,
      name: a.name,
      code: a.code,
      type: toLpuLabel(a.code, a.type),
      maxMarks: a.maxMarks,
      weightage: a.weightage <= 1 ? Math.round(a.weightage * 100) : Math.round(a.weightage),
      questions: a.questions.map((q) => ({
        id: q.id,
        questionNumber: q.questionNumber,
        text: q.description || '',
        maxMarks: q.maxMarks,
        coCode: q.courseOutcome.code,
      })),
    }));

    const selectedAssessment = requestedAssessmentId
      ? assessments.find((a) => a.id === requestedAssessmentId) || assessments[0] || null
      : assessments[0] || null;

    const questionIds = selectedAssessment ? selectedAssessment.questions.map((q) => q.id) : [];

    const existingMarks = questionIds.length
      ? await prisma.studentMark.findMany({
          where: {
            courseOfferingId: selectedOffering.id,
            questionId: { in: questionIds },
          },
          select: {
            studentId: true,
            questionId: true,
            marksObtained: true,
            status: true,
          },
        })
      : [];

    const markLookup = new Map<string, { marksObtained: number; isAbsent: boolean }>();
    for (const m of existingMarks) {
      markLookup.set(`${m.studentId}::${m.questionId}`, {
        marksObtained: m.marksObtained,
        isAbsent: m.status === 'ABSENT',
      });
    }

    let gradedStudentsCount = 0;
    let totalPercentSum = 0;
    let passCount = 0;
    let atRiskCount = 0;

    const assessmentMaxMarks = selectedAssessment?.maxMarks || 0;

    const students = enrollments.map((enr) => {
      const st = enr.student;
      const marks: Record<string, { marksObtained: number | null; isAbsent: boolean }> = {};
      let studentSum = 0;
      let hasAnyEntry = false;

      for (const qId of questionIds) {
        const rec = markLookup.get(`${st.id}::${qId}`);
        if (rec) {
          hasAnyEntry = true;
          marks[qId] = {
            marksObtained: rec.isAbsent ? 0 : rec.marksObtained,
            isAbsent: rec.isAbsent,
          };
          if (!rec.isAbsent) {
            studentSum += rec.marksObtained;
          }
        } else {
          marks[qId] = { marksObtained: null, isAbsent: false };
        }
      }

      if (hasAnyEntry && assessmentMaxMarks > 0) {
        gradedStudentsCount += 1;
        const pct = (studentSum / assessmentMaxMarks) * 100;
        totalPercentSum += pct;
        if (pct >= 60) passCount += 1;
        else atRiskCount += 1;
      }

      return {
        studentId: st.id,
        rollNumber: st.rollNumber || st.registerNumber,
        fullName: st.fullName,
        email: st.email || '',
        marks,
      };
    });

    const classAveragePercent =
      gradedStudentsCount > 0 ? Math.round((totalPercentSum / gradedStudentsCount) * 10) / 10 : 0;

    return NextResponse.json({
      offerings,
      selectedOfferingId: selectedOffering.id,
      assessments,
      selectedAssessmentId: selectedAssessment?.id || null,
      students,
      summary: {
        enrolledCount: students.length,
        gradedStudentsCount,
        classAveragePercent,
        passCount,
        atRiskCount,
      },
    });
  } catch (error) {
    console.error('GET /api/student-marks error:', error);
    return NextResponse.json(
      { error: 'Failed to load student marks ledger.' },
      { status: 500 }
    );
  }
}

interface IncomingMarkEntry {
  studentId: string;
  questionId: string;
  marksObtained: number | null;
  isAbsent?: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (READ_ONLY_ROLES.has(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Read-only role cannot modify student marks.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    if (user.role === 'HOD' && body?.hodOverride !== true) {
      return NextResponse.json(
        { error: 'Marks entry is restricted to Course Faculty unless HOD Override is unlocked.' },
        { status: 403 }
      );
    }
    const courseOfferingId =
      typeof body?.courseOfferingId === 'string' ? body.courseOfferingId.trim() : '';
    const assessmentId = typeof body?.assessmentId === 'string' ? body.assessmentId.trim() : '';
    const rawEntries: unknown[] = Array.isArray(body?.entries) ? body.entries : [];

    if (!courseOfferingId || !assessmentId) {
      return NextResponse.json(
        { error: 'courseOfferingId and assessmentId are required.' },
        { status: 400 }
      );
    }

    const offering = await prisma.courseOffering.findUnique({
      where: { id: courseOfferingId },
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
          where: { status: 'ENROLLED' },
          include: {
            student: { select: { id: true, rollNumber: true, fullName: true } },
          },
        },
      },
    });

    if (!offering) {
      return NextResponse.json({ error: 'Course offering not found.' }, { status: 404 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin) {
      const deptId = offering.course.program.department.id;
      if (user.role === 'FACULTY') {
        const ownsOffering = offering.facultyId === user.id;
        const sameDept = Boolean(user.departmentId && deptId === user.departmentId);
        if (!ownsOffering && !sameDept) {
          return NextResponse.json(
            { error: 'Forbidden: You do not have access to this course offering.' },
            { status: 403 }
          );
        }
      } else if (!user.departmentId || deptId !== user.departmentId) {
        return NextResponse.json(
          { error: 'Forbidden: You can only record marks within your department.' },
          { status: 403 }
        );
      }
    }

    const assessment = await prisma.assessment.findFirst({
      where: { id: assessmentId, courseOfferingId },
      include: {
        questions: {
          select: { id: true, questionNumber: true, maxMarks: true },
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
    const studentMap = new Map(offering.enrollments.map((e) => [e.student.id, e.student]));

    const validatedEntries: IncomingMarkEntry[] = [];
    for (const item of rawEntries) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Record<string, unknown>;
      const studentId = typeof e.studentId === 'string' ? e.studentId.trim() : '';
      const questionId = typeof e.questionId === 'string' ? e.questionId.trim() : '';
      const isAbsent = Boolean(e.isAbsent);
      const rawVal = e.marksObtained;

      const student = studentMap.get(studentId);
      const question = questionMap.get(questionId);
      if (!student || !question) continue;

      if (!isAbsent && rawVal !== null && rawVal !== undefined && rawVal !== '') {
        const num = Number(rawVal);
        if (isNaN(num) || num < 0 || num > question.maxMarks) {
          return NextResponse.json(
            {
              error: `Invalid marks (${rawVal}) for ${student.rollNumber} ${student.fullName} on ${question.questionNumber}. Must be between 0 and ${question.maxMarks}.`,
            },
            { status: 400 }
          );
        }
        validatedEntries.push({
          studentId,
          questionId,
          marksObtained: num,
          isAbsent: false,
        });
      } else {
        validatedEntries.push({
          studentId,
          questionId,
          marksObtained: isAbsent ? 0 : null,
          isAbsent,
        });
      }
    }

    const coResults = await prisma.$transaction(async (tx) => {
      let savedCount = 0;

      for (const entry of validatedEntries) {
        if (entry.marksObtained === null && !entry.isAbsent) {
          await tx.studentMark.deleteMany({
            where: {
              questionId: entry.questionId,
              studentId: entry.studentId,
            },
          });
        } else {
          await tx.studentMark.upsert({
            where: {
              questionId_studentId: {
                questionId: entry.questionId,
                studentId: entry.studentId,
              },
            },
            update: {
              marksObtained: entry.isAbsent ? 0 : Number(entry.marksObtained),
              status: entry.isAbsent ? 'ABSENT' : 'PRESENT',
            },
            create: {
              courseOfferingId,
              questionId: entry.questionId,
              studentId: entry.studentId,
              marksObtained: entry.isAbsent ? 0 : Number(entry.marksObtained),
              status: entry.isAbsent ? 'ABSENT' : 'PRESENT',
            },
          });
          savedCount += 1;
        }
      }

      // Recalculate live Direct CO Attainment across all assessments of this offering
      const allAssessments = await tx.assessment.findMany({
        where: { courseOfferingId },
        include: {
          questions: {
            include: {
              courseOutcome: { select: { id: true, code: true } },
              studentMarks: {
                where: { status: 'PRESENT' },
                select: { studentId: true, marksObtained: true },
              },
            },
          },
        },
      });

      // Preserve any existing indirect attainment from latest AttainmentRun if present
      const latestRun = await tx.attainmentRun.findFirst({
        where: { courseOfferingId },
        orderBy: { createdAt: 'desc' },
      });

      const existingIndirectMap = new Map<string, number>();
      if (latestRun?.resultsPayload) {
        try {
          const parsed = JSON.parse(latestRun.resultsPayload);
          const list = Array.isArray(parsed?.coResults) ? parsed.coResults : [];
          for (const item of list) {
            if (item?.coCode && typeof item?.indirectAttainment === 'number') {
              existingIndirectMap.set(String(item.coCode).toUpperCase(), item.indirectAttainment);
            }
          }
        } catch {
          // ignore malformed prior JSON
        }
      }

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
        const ciePercent = calcPassPct(cieTotals);
        const seePercent = calcPassPct(seeTotals);
        const directAttainment = Number(((directPercent / 100) * 3.0).toFixed(2));
        const indirectAttainment = existingIndirectMap.get(co.code.toUpperCase()) ?? null;
        const finalAttainment =
          indirectAttainment !== null
            ? Number((0.8 * directAttainment + 0.2 * indirectAttainment).toFixed(2))
            : directAttainment;
        const finalPercent = (finalAttainment / 3.0) * 100;
        const attainmentLevel =
          finalPercent >= 70 ? 3 : finalPercent >= 60 ? 2 : finalPercent >= 50 ? 1 : 0;

        return {
          coId: co.id,
          coCode: co.code,
          assessedStudents: studentTotals.size,
          directPercent,
          directAttainment,
          indirectAttainment,
          finalAttainment,
          attainmentLevel,
          cieAttainmentPercent: ciePercent,
          seeAttainmentPercent: seePercent,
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
          data: {
            resultsPayload: payloadString,
            overallScore,
          },
        });
      } else {
        await tx.attainmentRun.create({
          data: {
            courseOfferingId,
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
          action: 'UPDATE_STUDENT_MARKS',
          entityType: 'ASSESSMENT',
          entityId: assessment.id,
          details: JSON.stringify({
            courseCode: offering.course.code,
            section: offering.section,
            assessmentCode: assessment.code,
            savedCount,
            overallCoScore: overallScore,
          }),
        },
      });

      return { savedCount, computedCoResults };
    });

    return NextResponse.json({
      success: true,
      savedCount: coResults.savedCount,
      coResults: coResults.computedCoResults,
    });
  } catch (error) {
    console.error('POST /api/student-marks error:', error);
    return NextResponse.json(
      { error: 'Failed to save student marks and recalculate attainment.' },
      { status: 500 }
    );
  }
}
