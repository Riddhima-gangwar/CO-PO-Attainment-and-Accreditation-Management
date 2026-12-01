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
    const courseId = searchParams.get('courseId');
    const type = searchParams.get('type');

    const whereClause: any = {};

    if (offeringId && offeringId !== 'ALL') {
      whereClause.courseOfferingId = offeringId;
    } else if (courseId && courseId !== 'ALL') {
      whereClause.courseOffering = { courseId };
    }

    if (type && type !== 'ALL') {
      whereClause.type = type;
    }

    // Role-based department check for HOD
    if (session.role === 'HOD' && session.departmentId) {
      whereClause.courseOffering = {
        ...whereClause.courseOffering,
        course: {
          program: { departmentId: session.departmentId },
        },
      };
    }

    // Fetch assessments with questions and mapped course outcomes
    const assessments = await prisma.assessment.findMany({
      where: whereClause,
      include: {
        courseOffering: {
          include: {
            course: {
              select: {
                id: true,
                code: true,
                name: true,
                semester: true,
                credits: true,
                type: true,
                program: { select: { id: true, code: true, name: true } },
              },
            },
            faculty: {
              select: { id: true, fullName: true, email: true },
            },
            _count: {
              select: { enrollments: true, studentMarks: true },
            },
          },
        },
        questions: {
          include: {
            courseOutcome: {
              select: { id: true, code: true, bloomLevel: true, description: true },
            },
            _count: {
              select: { studentMarks: true },
            },
          },
          orderBy: { questionNumber: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Fetch available course offerings for the dropdown selector
    const offeringWhere: any = {};
    if (session.role === 'HOD' && session.departmentId) {
      offeringWhere.course = {
        program: { departmentId: session.departmentId },
      };
    }

    const offerings = await prisma.courseOffering.findMany({
      where: offeringWhere,
      include: {
        course: {
          select: {
            id: true,
            code: true,
            name: true,
            semester: true,
            credits: true,
            courseOutcomes: {
              where: { status: { not: 'ARCHIVED' } },
              select: { id: true, code: true, bloomLevel: true, description: true },
              orderBy: { code: 'asc' },
            },
          },
        },
        faculty: { select: { id: true, fullName: true, email: true } },
        _count: { select: { enrollments: true, assessments: true } },
      },
      orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }],
    });

    return NextResponse.json({ assessments, offerings });
  } catch (error) {
    console.error('Fetch assessments error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve assessment blueprints' },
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
            'Forbidden: Accreditation coordinators have read-only inspection access to assessment blueprints',
        },
        { status: 403 }
      );
    }

    if (!isAuthorizedRole(session.role, 'FACULTY')) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to create assessment' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      courseOfferingId,
      name,
      code,
      type = 'CIE',
      maxMarks,
      weightage = 0.2,
      examDate,
      questions = [],
    } = body;

    if (!courseOfferingId || !name || !code || maxMarks === undefined) {
      return NextResponse.json(
        { error: 'Course Offering ID, Assessment Name, Code, and Max Marks are required' },
        { status: 400 }
      );
    }

    const numMaxMarks = Number(maxMarks);
    if (isNaN(numMaxMarks) || numMaxMarks <= 0) {
      return NextResponse.json(
        { error: 'Maximum marks must be a positive number' },
        { status: 400 }
      );
    }

    const offering = await prisma.courseOffering.findUnique({
      where: { id: courseOfferingId },
      include: {
        course: {
          include: {
            program: { include: { department: true } },
            courseOutcomes: true,
          },
        },
      },
    });

    if (!offering) {
      return NextResponse.json({ error: 'Course offering not found' }, { status: 404 });
    }

    // Department match check for HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      offering.course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only create assessments for offerings in your department' },
        { status: 403 }
      );
    }

    // Check duplicate assessment code for this offering
    const existing = await prisma.assessment.findUnique({
      where: {
        courseOfferingId_code: {
          courseOfferingId,
          code: code.trim().toUpperCase(),
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: `Assessment code "${code.trim().toUpperCase()}" already exists for this course offering`,
        },
        { status: 409 }
      );
    }

    // Validate questions if provided
    const validCOIds = new Set(offering.course.courseOutcomes.map((co) => co.id));
    for (const q of questions) {
      if (q.courseOutcomeId && !validCOIds.has(q.courseOutcomeId)) {
        return NextResponse.json(
          {
            error: `Invalid Course Outcome ID for question ${q.questionNumber || ''}. It must belong to course ${offering.course.code}.`,
          },
          { status: 400 }
        );
      }
      if (q.maxMarks && Number(q.maxMarks) <= 0) {
        return NextResponse.json(
          { error: `Question ${q.questionNumber} maximum marks must be greater than 0.` },
          { status: 400 }
        );
      }
    }

    // Create Assessment and Questions atomically
    const result = await prisma.$transaction(async (tx) => {
      const assessment = await tx.assessment.create({
        data: {
          courseOfferingId,
          name: name.trim(),
          code: code.trim().toUpperCase(),
          type: type === 'SEE' ? 'SEE' : 'CIE',
          maxMarks: numMaxMarks,
          weightage: Number(weightage) || 0.2,
          examDate: examDate ? new Date(examDate) : null,
          status: 'PUBLISHED',
        },
      });

      for (const q of questions) {
        if (q.questionNumber && q.maxMarks && q.courseOutcomeId) {
          await tx.assessmentQuestion.create({
            data: {
              assessmentId: assessment.id,
              questionNumber: q.questionNumber.trim(),
              maxMarks: Number(q.maxMarks),
              courseOutcomeId: q.courseOutcomeId,
              bloomLevel: q.bloomLevel || null,
              description: q.description?.trim() || null,
            },
          });
        }
      }

      return assessment;
    });

    await logAuditEvent({
      institutionId: offering.course.program.department.institutionId,
      userId: session.userId,
      action: 'CREATE_ASSESSMENT',
      entityType: 'ASSESSMENT',
      entityId: result.id,
      details: {
        code: result.code,
        name: result.name,
        maxMarks: result.maxMarks,
        questionsCount: questions.length,
        courseCode: offering.course.code,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ assessment: result }, { status: 201 });
  } catch (error) {
    console.error('Create assessment error:', error);
    return NextResponse.json(
      { error: 'Failed to create assessment blueprint' },
      { status: 500 }
    );
  }
}
