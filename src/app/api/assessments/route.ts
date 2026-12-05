import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);
const READ_ONLY_ROLES = new Set(['AUDITOR', 'ACCREDITATION_COORDINATOR', 'PROGRAM_COORDINATOR']);

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    const { searchParams } = new URL(req.url);
    const requestedOfferingId = searchParams.get('offeringId')?.trim() || null;
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;

    let targetDepartmentId: string | null = null;
    if (isAdmin) {
      if (requestedDepartmentId && requestedDepartmentId !== 'ALL') {
        targetDepartmentId = requestedDepartmentId;
      } else if (!requestedDepartmentId && user.departmentId) {
        targetDepartmentId = user.departmentId;
      }
    } else if (user.role === 'FACULTY') {
      if (!user.departmentId) {
        targetDepartmentId = null;
      } else {
        targetDepartmentId = user.departmentId;
      }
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
        course: {
          select: {
            id: true,
            code: true,
            name: true,
            semester: true,
          },
        },
        faculty: {
          select: { id: true, fullName: true },
        },
        _count: {
          select: { enrollments: true, assessments: true },
        },
      },
      orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }, { section: 'asc' }],
    });

    const offerings = rawOfferings.map((o) => ({
      id: o.id,
      courseId: o.course.id,
      courseCode: o.course.code,
      courseTitle: o.course.name,
      section: o.section,
      academicYear: o.academicYear,
      facultyName: o.faculty?.fullName || 'Unassigned',
      enrolledCount: o._count.enrollments,
    }));

    if (rawOfferings.length === 0) {
      return NextResponse.json({
        offerings: [],
        selectedOfferingId: null,
        courseOutcomes: [],
        assessments: [],
        coDistribution: [],
      });
    }

    let selectedOffering = requestedOfferingId
      ? rawOfferings.find((o) => o.id === requestedOfferingId) || null
      : rawOfferings.find((o) => o._count.assessments > 0) || rawOfferings[0];

    if (requestedOfferingId && !selectedOffering) {
      const existing = await prisma.courseOffering.findUnique({
        where: { id: requestedOfferingId },
        select: { id: true },
      });
      if (existing) {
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

    const [courseOutcomes, rawAssessments] = await Promise.all([
      prisma.courseOutcome.findMany({
        where: { courseId: selectedOffering.course.id, status: { not: 'ARCHIVED' } },
        select: {
          id: true,
          code: true,
          description: true,
          bloomLevel: true,
        },
        orderBy: { code: 'asc' },
      }),
      prisma.assessment.findMany({
        where: { courseOfferingId: selectedOffering.id },
        include: {
          questions: {
            include: {
              courseOutcome: {
                select: { id: true, code: true, bloomLevel: true },
              },
              _count: {
                select: { studentMarks: true },
              },
            },
            orderBy: { questionNumber: 'asc' },
          },
        },
        orderBy: [{ createdAt: 'asc' }],
      }),
    ]);

    const enrolledCount = selectedOffering._count.enrollments;

    const coStatsMap = new Map<string, { totalMarks: number; questionCount: number }>();
    for (const co of courseOutcomes) {
      coStatsMap.set(co.code, { totalMarks: 0, questionCount: 0 });
    }

    const assessments = rawAssessments.map((a) => {
      const questions = a.questions.map((q) => {
        const coCode = q.courseOutcome.code;
        const prev = coStatsMap.get(coCode) || { totalMarks: 0, questionCount: 0 };
        coStatsMap.set(coCode, {
          totalMarks: prev.totalMarks + q.maxMarks,
          questionCount: prev.questionCount + 1,
        });

        return {
          id: q.id,
          questionNumber: q.questionNumber,
          text: q.description || '',
          maxMarks: q.maxMarks,
          courseOutcomeId: q.courseOutcomeId,
          coCode,
          bloomLevel: q.bloomLevel || q.courseOutcome.bloomLevel,
          correctOption: q.correctOption || 'A',
        };
      });

      const totalExpectedMarks = enrolledCount * questions.length;
      const totalEnteredMarks = a.questions.reduce(
        (sum, q) => sum + (q._count?.studentMarks ?? 0),
        0
      );
      const marksCompletionPercent =
        totalExpectedMarks > 0
          ? Math.min(100, Math.round((totalEnteredMarks / totalExpectedMarks) * 100))
          : 0;

      const upperCode = a.code.toUpperCase();
      const normalizedType =
        a.type === 'CIE' && ['CA1', 'CA2', 'CA3', 'MTE', 'IA1', 'IA2', 'CAS'].includes(upperCode)
          ? upperCode
          : a.type;

      return {
        id: a.id,
        name: a.name,
        code: a.code,
        type: normalizedType,
        maxMarks: a.maxMarks,
        weightage: a.weightage <= 1 ? Math.round(a.weightage * 100) : Math.round(a.weightage),
        conductedDate: a.examDate ? a.examDate.toISOString() : null,
        questions,
        marksCompletionPercent,
        hasMarks: totalEnteredMarks > 0,
      };
    });

    const coDistribution = Array.from(coStatsMap.entries()).map(([coCode, stats]) => ({
      coCode,
      totalMarks: stats.totalMarks,
      questionCount: stats.questionCount,
    }));

    return NextResponse.json({
      offerings,
      selectedOfferingId: selectedOffering.id,
      courseOutcomes,
      assessments,
      coDistribution,
    });
  } catch (error) {
    console.error('Fetch assessments error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve assessment blueprints.' },
      { status: 500 }
    );
  }
}

interface IncomingQuestion {
  questionNumber: string;
  text?: string;
  maxMarks: number;
  courseOutcomeId: string;
  bloomLevel?: string;
  correctOption?: string;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (READ_ONLY_ROLES.has(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Read-only role cannot create assessment blueprints.' },
        { status: 403 }
      );
    }

    if (user.role === 'HOD') {
      return NextResponse.json(
        { error: 'HOD role has read-only audit access to exam blueprints' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const courseOfferingId =
      typeof body?.courseOfferingId === 'string' ? body.courseOfferingId.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const rawType = typeof body?.type === 'string' ? body.type.trim().toUpperCase().replace(/-/g, '') : 'CA1';
    const type = ['CA1', 'CA2', 'CA3', 'MTE', 'ETE', 'IA1', 'IA2', 'CAS', 'SEE', 'CIE'].includes(rawType)
      ? rawType
      : 'CA1';
    const weightage = Number(body?.weightage ?? 20);
    const conductedDate = body?.conductedDate ? new Date(body.conductedDate) : null;
    const rawQuestions: unknown[] = Array.isArray(body?.questions) ? body.questions : [];

    if (!courseOfferingId || !name) {
      return NextResponse.json(
        { error: 'courseOfferingId and assessment name are required.' },
        { status: 400 }
      );
    }

    if (rawQuestions.length === 0) {
      return NextResponse.json(
        { error: 'At least one question mapped to a CO is required.' },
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
              select: { id: true, code: true, bloomLevel: true },
            },
          },
        },
        assessments: {
          select: { code: true },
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
          { error: 'Forbidden: You can only create assessments within your department.' },
          { status: 403 }
        );
      }
    }

    const validCoMap = new Map(
      offering.course.courseOutcomes.map((co) => [co.id, co])
    );

    const validatedQuestions: IncomingQuestion[] = [];
    const seenQNumbers = new Set<string>();

    for (const item of rawQuestions) {
      if (!item || typeof item !== 'object') continue;
      const q = item as Record<string, unknown>;
      const questionNumber =
        typeof q.questionNumber === 'string' ? q.questionNumber.trim() : '';
      const text = typeof q.text === 'string' ? q.text.trim() : '';
      const maxMarks = Number(q.maxMarks);
      const courseOutcomeId =
        typeof q.courseOutcomeId === 'string' ? q.courseOutcomeId.trim() : '';
      const bloomLevel =
        typeof q.bloomLevel === 'string' && q.bloomLevel.trim()
          ? q.bloomLevel.trim()
          : validCoMap.get(courseOutcomeId)?.bloomLevel || undefined;

      if (!questionNumber || seenQNumbers.has(questionNumber.toUpperCase())) {
        return NextResponse.json(
          { error: `Duplicate or missing question number: "${questionNumber}".` },
          { status: 400 }
        );
      }
      if (!validCoMap.has(courseOutcomeId)) {
        return NextResponse.json(
          { error: `Invalid Course Outcome for question ${questionNumber}.` },
          { status: 400 }
        );
      }
      if (isNaN(maxMarks) || maxMarks <= 0) {
        return NextResponse.json(
          { error: `Question ${questionNumber} maxMarks must be greater than 0.` },
          { status: 400 }
        );
      }

      seenQNumbers.add(questionNumber.toUpperCase());
      const rawOpt = typeof q.correctOption === 'string' ? q.correctOption.trim().toUpperCase() : 'A';
      const correctOption = ['A', 'B', 'C', 'D'].includes(rawOpt) ? rawOpt : 'A';
      validatedQuestions.push({
        questionNumber,
        text,
        maxMarks,
        courseOutcomeId,
        bloomLevel,
        correctOption,
      });
    }

    const totalMarks = validatedQuestions.reduce((sum, q) => sum + q.maxMarks, 0);

    const existingCodes = new Set(offering.assessments.map((a) => a.code.toUpperCase()));
    let generatedCode = type;
    let suffix = 2;
    while (existingCodes.has(generatedCode)) {
      generatedCode = `${type}-${suffix}`;
      suffix += 1;
    }

    const created = await prisma.$transaction(async (tx) => {
      const assessment = await tx.assessment.create({
        data: {
          courseOfferingId,
          name,
          code: generatedCode,
          type,
          maxMarks: totalMarks,
          weightage: !isNaN(weightage) && weightage > 0 ? weightage : 20,
          examDate: conductedDate && !isNaN(conductedDate.getTime()) ? conductedDate : null,
          status: 'PUBLISHED',
          questions: {
            create: validatedQuestions.map((q) => ({
              questionNumber: q.questionNumber,
              maxMarks: q.maxMarks,
              courseOutcomeId: q.courseOutcomeId,
              bloomLevel: q.bloomLevel || null,
              correctOption: q.correctOption || 'A',
              description: q.text || null,
            })),
          },
        },
        include: {
          questions: {
            include: {
              courseOutcome: {
                select: { id: true, code: true, bloomLevel: true },
              },
            },
            orderBy: { questionNumber: 'asc' },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          institutionId: offering.course.program.department.institutionId,
          userId: user.id,
          action: 'CREATE_ASSESSMENT',
          entityType: 'ASSESSMENT',
          entityId: assessment.id,
          details: JSON.stringify({
            courseCode: offering.course.code,
            section: offering.section,
            code: assessment.code,
            name: assessment.name,
            type: assessment.type,
            maxMarks: assessment.maxMarks,
            questionsCount: validatedQuestions.length,
          }),
        },
      });

      return assessment;
    });

    return NextResponse.json({ assessment: created }, { status: 201 });
  } catch (error) {
    console.error('Create assessment error:', error);
    return NextResponse.json(
      { error: 'Failed to create assessment blueprint.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (READ_ONLY_ROLES.has(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Read-only role cannot delete assessment blueprints.' },
        { status: 403 }
      );
    }

    if (user.role === 'HOD') {
      return NextResponse.json(
        { error: 'HOD role has read-only audit access to exam blueprints' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id')?.trim() || '';
    if (!id) {
      return NextResponse.json({ error: 'Assessment id is required.' }, { status: 400 });
    }

    const assessment = await prisma.assessment.findUnique({
      where: { id },
      include: {
        courseOffering: {
          include: {
            course: {
              include: {
                program: { include: { department: true } },
              },
            },
          },
        },
      },
    });

    if (!assessment) {
      return NextResponse.json({ error: 'Assessment not found.' }, { status: 404 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin) {
      const deptId = assessment.courseOffering.course.program.department.id;
      if (user.role === 'FACULTY') {
        const ownsOffering = assessment.courseOffering.facultyId === user.id;
        const sameDept = Boolean(user.departmentId && deptId === user.departmentId);
        if (!ownsOffering && !sameDept) {
          return NextResponse.json(
            { error: 'Forbidden: You do not have access to this assessment.' },
            { status: 403 }
          );
        }
      } else if (!user.departmentId || deptId !== user.departmentId) {
        return NextResponse.json(
          { error: 'Forbidden: You can only delete assessments within your department.' },
          { status: 403 }
        );
      }
    }

    const marksCount = await prisma.studentMark.count({
      where: { question: { assessmentId: id } },
    });

    if (marksCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete "${assessment.name}" because ${marksCount} student mark(s) are already recorded.`,
        },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.assessment.delete({ where: { id } });

      await tx.auditLog.create({
        data: {
          institutionId: assessment.courseOffering.course.program.department.institutionId,
          userId: user.id,
          action: 'DELETE_ASSESSMENT',
          entityType: 'ASSESSMENT',
          entityId: id,
          details: JSON.stringify({
            courseCode: assessment.courseOffering.course.code,
            section: assessment.courseOffering.section,
            code: assessment.code,
            name: assessment.name,
          }),
        },
      });
    });

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error) {
    console.error('Delete assessment error:', error);
    return NextResponse.json(
      { error: 'Failed to delete assessment blueprint.' },
      { status: 500 }
    );
  }
}
