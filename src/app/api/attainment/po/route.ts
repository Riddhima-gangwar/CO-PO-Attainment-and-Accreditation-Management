import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';
import { getInstitutionalAttainmentConfig } from '@/lib/attainment/config';
import {
  calculateCoursePoContributions,
  calculateProgramPoAttainmentPipeline,
  CoursePoRollupSummary,
  CourseCOAttainment,
  CoPoMapEntry,
} from '@/lib/attainment/po-engine';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const programId = searchParams.get('programId');

    // If no programId provided, return list of available programs
    if (!programId) {
      const programs = await prisma.program.findMany({
        include: {
          department: { select: { id: true, name: true, code: true } },
          _count: { select: { courses: true, programOutcomes: true, programSpecificOutcomes: true } },
        },
        orderBy: { code: 'asc' },
      });
      return NextResponse.json({ programs });
    }

    const academicYear = searchParams.get('academicYear') || '2024-2025';
    const batch = searchParams.get('batch') || '2022-2026';
    const config = await getInstitutionalAttainmentConfig({
      programId: programId || undefined,
      explicitDirectWeight: searchParams.has('directWeight') ? parseFloat(searchParams.get('directWeight')!) : undefined,
      explicitIndirectWeight: searchParams.has('indirectWeight') ? parseFloat(searchParams.get('indirectWeight')!) : undefined,
    });
    const directWeight = config.directWeight;
    const indirectWeight = config.indirectWeight;

    // 1. Fetch Program, Outcomes & Courses
    const program = await prisma.program.findUnique({
      where: { id: programId },
      include: {
        department: { include: { institution: true } },
        programOutcomes: { orderBy: { code: 'asc' } },
        programSpecificOutcomes: { orderBy: { code: 'asc' } },
        courses: {
          include: {
            courseOutcomes: {
              include: {
                coPoMappings: { include: { programOutcome: true } },
                coPsoMappings: { include: { programSpecificOutcome: true } },
              },
              orderBy: { code: 'asc' },
            },
            offerings: {
              include: {
                attainmentRuns: {
                  where: { status: 'LOCKED' },
                  orderBy: { createdAt: 'desc' },
                  take: 1,
                },
              },
            },
          },
          orderBy: { semester: 'asc' },
        },
        programAttainmentRuns: {
          where: { academicYear, batch },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!program) {
      return NextResponse.json({ error: 'Program not found' }, { status: 404 });
    }

    // 2. Compute course-by-course PO rollup ONLY from courses with a LOCKED AttainmentRun
    // Formula: coursePo = sum(coFinal * weight) / sum(weight); programPo = avg(coursePo across locked courses)
    const coursesTotal = program.courses.length;
    const courseRollups: CoursePoRollupSummary[] = [];

    program.courses.forEach((course) => {
      const lockedOffering =
        course.offerings.find((o) => o.academicYear === academicYear && o.attainmentRuns.length > 0) ||
        course.offerings.find((o) => o.attainmentRuns.length > 0);

      if (!lockedOffering) {
        return; // Exclude courses without a LOCKED AttainmentRun
      }

      const coAttainmentMap: Record<string, number> = {};
      try {
        const runPayload = JSON.parse(lockedOffering.attainmentRuns[0].resultsPayload);
        const coResults = runPayload.summary?.coResults ?? runPayload.coResults;
        if (Array.isArray(coResults)) {
          coResults.forEach((coRes: any) => {
            if (typeof coRes.finalAttainment === 'number') {
              coAttainmentMap[coRes.coCode] = coRes.finalAttainment;
            }
          });
        }
      } catch {
        console.warn('Failed to parse attainment run payload for course', course.code);
        return;
      }

      const coAttainments: CourseCOAttainment[] = course.courseOutcomes
        .filter((co) => coAttainmentMap[co.code] !== undefined)
        .map((co) => ({
          coCode: co.code,
          bloomLevel: co.bloomLevel,
          finalAttainment: coAttainmentMap[co.code],
        }));

      if (coAttainments.length === 0) {
        return;
      }

      // Gather mappings
      const coPoEntries: CoPoMapEntry[] = [];
      const coPsoEntries: CoPoMapEntry[] = [];

      course.courseOutcomes.forEach((co) => {
        co.coPoMappings.forEach((m) => {
          coPoEntries.push({
            coCode: co.code,
            poCode: m.programOutcome.code,
            level: m.correlationLevel,
          });
        });
        co.coPsoMappings.forEach((m) => {
          coPsoEntries.push({
            coCode: co.code,
            poCode: m.programSpecificOutcome.code,
            level: m.correlationLevel,
          });
        });
      });

      const poContributions = calculateCoursePoContributions(
        coAttainments,
        coPoEntries,
        program.programOutcomes.map((p) => ({ code: p.code, title: p.title }))
      );

      const psoContributions = calculateCoursePoContributions(
        coAttainments,
        coPsoEntries,
        program.programSpecificOutcomes.map((p) => ({ code: p.code, title: p.title }))
      );

      courseRollups.push({
        courseCode: course.code,
        courseName: course.name,
        semester: course.semester,
        credits: course.credits,
        poContributions,
        psoContributions,
      });
    });

    const coursesIncluded = courseRollups.length;

    // 3. Run Program Attainment Pipeline (empty if no LOCKED runs exist)
    const poResults =
      coursesIncluded === 0
        ? []
        : program.programOutcomes.map((po) => {
            const contributingCourses: string[] = [];
            const scores: number[] = [];
            courseRollups.forEach((cr) => {
              const val = cr.poContributions[po.code];
              if (val !== null && val !== undefined) {
                scores.push(val);
                contributingCourses.push(cr.courseCode);
              }
            });
            const directAttainment =
              scores.length > 0 ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0;
            const indirectAttainment = 0;
            const finalAttainment = directAttainment;
            const targetBenchmark = po.targetScore ? parseFloat(po.targetScore.toFixed(1)) : 2.0;
            const gap = parseFloat((targetBenchmark - finalAttainment).toFixed(2));
            return {
              poCode: po.code,
              title: po.title,
              description: po.description,
              directAttainment,
              indirectAttainment,
              finalAttainment,
              targetBenchmark,
              gap,
              isTargetMet: finalAttainment >= targetBenchmark,
              contributingCourses,
              coursesIncluded: contributingCourses.length,
              coursesTotal,
            };
          });

    const psoResults =
      coursesIncluded === 0
        ? []
        : program.programSpecificOutcomes.map((pso) => {
            const contributingCourses: string[] = [];
            const scores: number[] = [];
            courseRollups.forEach((cr) => {
              const val = cr.psoContributions[pso.code];
              if (val !== null && val !== undefined) {
                scores.push(val);
                contributingCourses.push(cr.courseCode);
              }
            });
            const directAttainment =
              scores.length > 0 ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0;
            const indirectAttainment = 0;
            const finalAttainment = directAttainment;
            const targetBenchmark = pso.targetScore ? parseFloat(pso.targetScore.toFixed(1)) : 2.0;
            const gap = parseFloat((targetBenchmark - finalAttainment).toFixed(2));
            return {
              psoCode: pso.code,
              title: pso.title,
              description: pso.description,
              directAttainment,
              indirectAttainment,
              finalAttainment,
              targetBenchmark,
              gap,
              isTargetMet: finalAttainment >= targetBenchmark,
              contributingCourses,
              coursesIncluded: contributingCourses.length,
              coursesTotal,
            };
          });

    const overallPoAttainment =
      poResults.length > 0
        ? parseFloat((poResults.reduce((acc, r) => acc + r.finalAttainment, 0) / poResults.length).toFixed(2))
        : 0;
    const overallPsoAttainment =
      psoResults.length > 0
        ? parseFloat((psoResults.reduce((acc, r) => acc + r.finalAttainment, 0) / psoResults.length).toFixed(2))
        : 0;

    const programSummary = {
      programCode: program.code,
      programName: program.name,
      academicYear,
      batch,
      totalCoursesEvaluated: coursesIncluded,
      coursesIncluded,
      coursesTotal,
      overallPoAttainment,
      overallPsoAttainment,
      poResults,
      psoResults,
      courseRollups,
      directWeightUsed: directWeight,
      indirectWeightUsed: indirectWeight,
    };

    const activeSnapshot = program.programAttainmentRuns[0] || null;

    return NextResponse.json({
      success: true,
      config,
      coursesIncluded,
      coursesTotal,
      program: {
        id: program.id,
        code: program.code,
        name: program.name,
        department: program.department.name,
        institution: program.department.institution.name,
      },
      academicYear,
      batch,
      isLocked: activeSnapshot ? activeSnapshot.status === 'LOCKED' : false,
      snapshot: activeSnapshot,
      summary: programSummary,
    });
  } catch (error) {
    console.error('PO Attainment calculation error:', error);
    return NextResponse.json(
      { error: 'Internal server error while computing PO attainment' },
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

    // Role check: Only Super Admin, Institution Admin, HOD, or Accreditation Coordinator can freeze PO snapshots
    const allowedRoles = ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'HOD', 'ACCREDITATION_COORDINATOR'];
    if (!allowedRoles.includes(session.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to freeze institutional PO attainment. Only Super Admin, HOD, or Accreditation Coordinator can freeze SAR snapshots.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { programId, academicYear, batch, directWeightage, indirectWeightage, summaryPayload } = body;

    if (!programId || !summaryPayload) {
      return NextResponse.json(
        { error: 'programId and summaryPayload are required' },
        { status: 400 }
      );
    }

    const program = await prisma.program.findUnique({
      where: { id: programId },
      include: { department: true },
    });

    if (!program) {
      return NextResponse.json({ error: 'Program not found' }, { status: 404 });
    }

    // Check department constraint for HOD
    if (session.role === 'HOD' && session.departmentId && program.departmentId !== session.departmentId) {
      return NextResponse.json(
        { error: 'Forbidden: HOD can only freeze attainment snapshots for programs within their assigned department.' },
        { status: 403 }
      );
    }

    const postConfig = await getInstitutionalAttainmentConfig({
      programId,
      explicitDirectWeight: typeof directWeightage === 'number' ? directWeightage : undefined,
      explicitIndirectWeight: typeof indirectWeightage === 'number' ? indirectWeightage : undefined,
    });
    const effectiveDirectWeight = postConfig.directWeight;
    const effectiveIndirectWeight = postConfig.indirectWeight;

    // Cryptographic Checksum for NBA / NAAC audit trail
    const payloadString = JSON.stringify(summaryPayload);
    const checksum = crypto.createHash('sha256').update(payloadString).digest('hex');

    const run = await prisma.programAttainmentRun.create({
      data: {
        programId,
        academicYear: academicYear || '2024-2025',
        batch: batch || '2022-2026',
        directWeightage: effectiveDirectWeight,
        indirectWeightage: effectiveIndirectWeight,
        overallPoScore: Number(summaryPayload.overallPoAttainment) || 0,
        resultsPayload: payloadString,
        status: 'LOCKED',
        checksumSha256: checksum,
        approvedBy: session.fullName,
      },
    });

    await logAuditEvent({
      institutionId: program.department.institutionId,
      userId: session.userId,
      action: 'FREEZE_PROGRAM_PO_SNAPSHOT',
      entityType: 'PROGRAM_ATTAINMENT_RUN',
      entityId: run.id,
      details: {
        programCode: program.code,
        academicYear: run.academicYear,
        batch: run.batch,
        overallPoScore: run.overallPoScore,
        checksumSha256: checksum,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: 'Program PO attainment successfully locked with cryptographic audit checksum',
      snapshot: run,
    });
  } catch (error) {
    console.error('Freeze PO attainment error:', error);
    return NextResponse.json(
      { error: 'Failed to freeze program attainment snapshot' },
      { status: 500 }
    );
  }
}
