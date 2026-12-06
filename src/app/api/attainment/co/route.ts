import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';
import { getInstitutionalAttainmentConfig } from '@/lib/attainment/config';
import {
  calculateQuestionAttainment,
  calculateAssessmentCOAttainment,
  calculateCourseAttainmentPipeline,
  classifyAssessmentGroup,
  QuestionScoreInput,
  QuestionAttainmentResult,
} from '@/lib/attainment/engine';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const offeringId = searchParams.get('offeringId');

    // Dynamic institutional attainment configuration from database with query override support
    const config = await getInstitutionalAttainmentConfig({
      offeringId: offeringId || undefined,
      explicitThreshold: searchParams.has('threshold') ? parseFloat(searchParams.get('threshold')!) / 100 : undefined,
      explicitDirectWeight: searchParams.has('directWeight') ? parseFloat(searchParams.get('directWeight')!) : undefined,
      explicitIndirectWeight: searchParams.has('indirectWeight') ? parseFloat(searchParams.get('indirectWeight')!) : undefined,
      explicitCieWeight: searchParams.has('cieWeight') ? parseFloat(searchParams.get('cieWeight')!) : undefined,
      explicitSeeWeight: searchParams.has('seeWeight') ? parseFloat(searchParams.get('seeWeight')!) : undefined,
    });
    const targetThreshold = config.targetThresholdRatio;
    const directWeight = config.directWeight;
    const indirectWeight = config.indirectWeight;
    const cieWeight = config.cieWeight;
    const seeWeight = config.seeWeight;

    // Role-based scoping for course offerings
    const offeringWhere: any = {};
    if (session.role === 'HOD' && session.departmentId) {
      offeringWhere.course = {
        program: { departmentId: session.departmentId },
      };
    }

    const offerings = await prisma.courseOffering.findMany({
      where: offeringWhere,
      include: {
        course: { select: { id: true, code: true, name: true, semester: true } },
        faculty: { select: { id: true, fullName: true, email: true } },
        _count: { select: { enrollments: true, studentMarks: true, assessments: true } },
      },
      orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }],
    });

    // If no offeringId provided, return list of available offerings
    if (!offeringId) {
      return NextResponse.json({ offerings });
    }

    // 1. Fetch Course Offering Details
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
        faculty: { select: { id: true, fullName: true, email: true } },
        enrollments: {
          where: { status: 'ENROLLED' },
          include: { student: true },
        },
        assessments: {
          include: {
            questions: {
              include: { courseOutcome: true },
              orderBy: { questionNumber: 'asc' },
            },
          },
          orderBy: { code: 'asc' },
        },
        attainmentRuns: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!offering) {
      return NextResponse.json({ error: 'Course offering not found' }, { status: 404 });
    }

    // Role-based department check for HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      offering.course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only access offerings in your department' },
        { status: 403 }
      );
    }

    const students = offering.enrollments.map((e) => e.student);
    const courseOutcomes = offering.course.courseOutcomes;

    // 2. Fetch all marks recorded for this offering
    const allMarks = await prisma.studentMark.findMany({
      where: { courseOfferingId: offeringId },
    });

    // Group marks by questionId: marksByQuestion[questionId] = QuestionScoreInput[]
    const marksByQuestion: Record<string, QuestionScoreInput[]> = {};
    allMarks.forEach((m) => {
      if (!marksByQuestion[m.questionId]) {
        marksByQuestion[m.questionId] = [];
      }
      marksByQuestion[m.questionId].push({
        marksObtained: m.marksObtained,
        status: m.status,
      });
    });

    // 3. Compute question-level attainments and group by assessment
    const assessmentResultsList: Record<string, any>[] = [];
    const questionAuditLog: QuestionAttainmentResult[] = [];

    offering.assessments.forEach((assessment) => {
      const assessmentQuestionResults: QuestionAttainmentResult[] = [];

      assessment.questions.forEach((q) => {
        const scores = marksByQuestion[q.id] || [];
        const qResult = calculateQuestionAttainment(
          `${assessment.code}_${q.questionNumber}`,
          q.maxMarks,
          q.courseOutcome.code,
          scores,
          targetThreshold
        );
        assessmentQuestionResults.push(qResult);
        questionAuditLog.push(qResult);
      });

      const assessmentCOScores = calculateAssessmentCOAttainment(assessmentQuestionResults);
      assessmentResultsList.push({
        assessmentCode: assessment.code,
        assessmentName: assessment.name,
        type: assessment.type,
        maxMarks: assessment.maxMarks,
        weightage: assessment.weightage,
        coScores: assessmentCOScores,
        questionsCount: assessment.questions.length,
      });
    });

    // Separate CIE and SEE assessments
    const cieAssessments = assessmentResultsList
      .filter((a) => classifyAssessmentGroup(a.type, a.assessmentCode) === 'CIE')
      .map((a) => a.coScores);

    const seeAssessmentObj = assessmentResultsList.find(
      (a) => classifyAssessmentGroup(a.type, a.assessmentCode) === 'SEE'
    );
    const seeAssessment = seeAssessmentObj ? seeAssessmentObj.coScores : undefined;

    // 4. Run Overall Attainment Pipeline
    const attainmentSummary = calculateCourseAttainmentPipeline({
      courseCode: offering.course.code,
      academicYear: offering.academicYear,
      totalStudents: students.length,
      courseOutcomes: courseOutcomes.map((co) => ({
        code: co.code,
        bloomLevel: co.bloomLevel,
        targetPercentage: co.targetPercentage,
      })),
      cieAssessmentResults: cieAssessments,
      seeAssessmentResult: seeAssessment,
      cieWeight,
      seeWeight,
      directWeight,
      indirectWeight,
    });

    const latestSnapshot = offering.attainmentRuns[0] || null;

    return NextResponse.json({
      offering: {
        id: offering.id,
        academicYear: offering.academicYear,
        semester: offering.semester,
        section: offering.section,
        status: offering.status,
        faculty: offering.faculty,
        course: {
          id: offering.course.id,
          code: offering.course.code,
          name: offering.course.name,
          credits: offering.course.credits,
          type: offering.course.type,
          program: offering.course.program,
        },
      },
      summary: attainmentSummary,
      assessments: assessmentResultsList,
      questionAuditLog,
      latestSnapshot,
      offerings,
      config,
    });
  } catch (error) {
    console.error('Attainment calculation error:', error);
    return NextResponse.json(
      { error: 'Failed to compute attainment engine pipeline' },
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

    // 5-Role capabilities: Only HOD and SUPER_ADMIN can freeze attainment runs
    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json(
        {
          error:
            'Forbidden: Only the Head of Department (HOD) or Super Admin can formally freeze and approve attainment snapshots',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { offeringId, summaryPayload } = body;
    const config = await getInstitutionalAttainmentConfig({
      offeringId,
      explicitDirectWeight: typeof body.directWeightage === 'number' ? body.directWeightage : undefined,
      explicitIndirectWeight: typeof body.indirectWeightage === 'number' ? body.indirectWeightage : undefined,
    });
    const directWeightage = config.directWeight;
    const indirectWeightage = config.indirectWeight;

    if (!offeringId || !summaryPayload) {
      return NextResponse.json(
        { error: 'Offering ID and summary payload are required' },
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
      return NextResponse.json({ error: 'Course offering not found' }, { status: 404 });
    }

    // Department match check for HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      offering.course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only freeze attainment runs in your department' },
        { status: 403 }
      );
    }

    // Generate Cryptographic SHA-256 Checksum for tamper-proof accreditation audit
    const payloadString = JSON.stringify(summaryPayload);
    const checksum = crypto.createHash('sha256').update(payloadString).digest('hex');

    // Create immutable AttainmentRun record
    const run = await prisma.attainmentRun.create({
      data: {
        courseOfferingId: offeringId,
        academicYear: offering.academicYear,
        resultsPayload: payloadString,
        directWeightage: Number(directWeightage) || 0.8,
        indirectWeightage: Number(indirectWeightage) || 0.2,
        overallScore: Number(summaryPayload.overallCourseAttainment) || 0,
        status: 'LOCKED',
        checksumSha256: checksum,
        approvedBy: session.fullName || 'Academic Authority',
      },
    });

    // Update offering status to MARKS_LOCKED
    await prisma.courseOffering.update({
      where: { id: offeringId },
      data: { status: 'MARKS_LOCKED' },
    });

    await logAuditEvent({
      institutionId: offering.course.program.department.institutionId,
      userId: session.userId,
      action: 'FREEZE_ATTAINMENT_SNAPSHOT',
      entityType: 'ATTAINMENT_RUN',
      entityId: run.id,
      details: {
        courseCode: offering.course.code,
        checksumSha256: checksum,
        overallScore: run.overallScore,
        frozenByRole: session.role,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: 'Attainment calculation successfully locked with cryptographic SHA-256 audit seal',
      snapshot: run,
    });
  } catch (error) {
    console.error('Freeze attainment error:', error);
    return NextResponse.json(
      { error: 'Failed to freeze attainment snapshot' },
      { status: 500 }
    );
  }
}
