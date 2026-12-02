import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

async function resolveTargetDepartmentId(
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  requestedDepartmentId: string | null
): Promise<string | null> {
  const isAdmin = ADMIN_ROLES.has(user.role);
  if (!isAdmin && user.role !== 'HOD') return null;
  if (isAdmin && requestedDepartmentId) {
    return requestedDepartmentId;
  }
  if (user.departmentId) {
    return user.departmentId;
  }
  if (isAdmin) {
    const firstDept = await prisma.department.findFirst({
      where: {
        status: 'ACTIVE',
        ...(user.institutionId ? { institutionId: user.institutionId } : {}),
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    return firstDept?.id ?? null;
  }
  return null;
}

function numericCodeSort(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;
    const targetDepartmentId = await resolveTargetDepartmentId(user, requestedDepartmentId);

    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    const programs = await prisma.program.findMany({
      where: { departmentId: targetDepartmentId, status: 'ACTIVE' },
      include: {
        programOutcomes: {
          where: { status: 'ACTIVE' },
          include: {
            coPoMappings: {
              where: { correlationLevel: { gt: 0 } },
              include: {
                courseOutcome: {
                  include: {
                    course: {
                      select: { id: true, code: true, name: true },
                    },
                  },
                },
              },
            },
          },
        },
        programSpecificOutcomes: {
          where: { status: 'ACTIVE' },
          include: {
            coPsoMappings: {
              where: { correlationLevel: { gt: 0 } },
              include: {
                courseOutcome: {
                  include: {
                    course: {
                      select: { id: true, code: true, name: true },
                    },
                  },
                },
              },
            },
          },
        },
        programAttainmentRuns: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const attainmentRuns = await prisma.attainmentRun.findMany({
      where: {
        courseOffering: {
          course: { program: { departmentId: targetDepartmentId } },
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        courseOffering: {
          select: { courseId: true },
        },
      },
    });

    // Latest CO-level & Course-level scores out of 3.0 per courseId
    const courseScoreMap = new Map<string, number>();
    const coScoreMap = new Map<string, number>(); // key: `${courseId}::${coCode}`

    for (const run of attainmentRuns) {
      const courseId = run.courseOffering.courseId;
      if (!courseScoreMap.has(courseId)) {
        courseScoreMap.set(courseId, run.overallScore);
      }
      if (run.resultsPayload) {
        try {
          const parsed = JSON.parse(run.resultsPayload);
          const coList = Array.isArray(parsed?.summary?.coResults)
            ? parsed.summary.coResults
            : Array.isArray(parsed?.coResults)
              ? parsed.coResults
              : [];
          for (const item of coList) {
            const coCode = String(item.coCode || item.code || '').toUpperCase();
            if (!coCode) continue;
            const key = `${courseId}::${coCode}`;
            if (!coScoreMap.has(key) && typeof item.finalAttainment === 'number') {
              coScoreMap.set(key, item.finalAttainment);
            }
          }
        } catch {
          // Ignore malformed JSON payload
        }
      }
    }

    // Optional ProgramAttainmentRun fallback scores by outcome code
    const programRunFallback = new Map<string, number>();
    for (const prog of programs) {
      const latestProgRun = prog.programAttainmentRuns[0];
      if (!latestProgRun?.resultsPayload) continue;
      try {
        const parsed = JSON.parse(latestProgRun.resultsPayload);
        const list = Array.isArray(parsed?.outcomes)
          ? parsed.outcomes
          : Array.isArray(parsed?.poResults)
            ? parsed.poResults
            : [];
        for (const item of list) {
          const code = String(item.code || item.poCode || '').toUpperCase();
          const score =
            typeof item.attainedScore === 'number'
              ? item.attainedScore
              : typeof item.score === 'number'
                ? item.score
                : null;
          if (code && score !== null && !programRunFallback.has(code)) {
            programRunFallback.set(code, score);
          }
        }
      } catch {
        // Ignore invalid payload
      }
    }

    type OutcomeRow = {
      id: string;
      code: string;
      type: 'PO' | 'PSO';
      title: string;
      target: number;
      attainedScore: number | null;
      attainedPercent: number | null;
      mappedCoursesCount: number;
      status: 'MET' | 'GAP' | 'PENDING';
      contributingCourses: Array<{
        courseCode: string;
        courseTitle: string;
        weight: number;
        scoreOutOf3: number | null;
      }>;
    };

    const poRows: OutcomeRow[] = [];
    const psoRows: OutcomeRow[] = [];

    const buildOutcomeRow = (
      id: string,
      code: string,
      type: 'PO' | 'PSO',
      title: string,
      targetScore: number,
      mappings: Array<{
        correlationLevel: number;
        courseOutcome: {
          code: string;
          course: { id: string; code: string; name: string };
        };
      }>
    ): OutcomeRow => {
      const target = targetScore || 2.0;

      // Aggregate per mapped course (max weight & weighted CO score)
      const byCourse = new Map<
        string,
        {
          courseCode: string;
          courseTitle: string;
          maxWeight: number;
          weightedScoreSum: number;
          weightSum: number;
        }
      >();

      let totalWeightedScore = 0;
      let totalWeight = 0;

      for (const m of mappings) {
        const c = m.courseOutcome.course;
        const coKey = `${c.id}::${m.courseOutcome.code.toUpperCase()}`;
        const coScore = coScoreMap.get(coKey) ?? courseScoreMap.get(c.id) ?? null;

        const existing = byCourse.get(c.id) || {
          courseCode: c.code,
          courseTitle: c.name,
          maxWeight: 0,
          weightedScoreSum: 0,
          weightSum: 0,
        };
        existing.maxWeight = Math.max(existing.maxWeight, m.correlationLevel);
        if (coScore !== null) {
          existing.weightedScoreSum += coScore * m.correlationLevel;
          existing.weightSum += m.correlationLevel;
          totalWeightedScore += coScore * m.correlationLevel;
          totalWeight += m.correlationLevel;
        }
        byCourse.set(c.id, existing);
      }

      const contributingCourses = Array.from(byCourse.values()).map((entry) => ({
        courseCode: entry.courseCode,
        courseTitle: entry.courseTitle,
        weight: entry.maxWeight,
        scoreOutOf3:
          entry.weightSum > 0
            ? Number((entry.weightedScoreSum / entry.weightSum).toFixed(2))
            : null,
      }));

      let attainedScore: number | null =
        totalWeight > 0 ? Number((totalWeightedScore / totalWeight).toFixed(2)) : null;

      if (attainedScore === null && programRunFallback.has(code.toUpperCase())) {
        attainedScore = Number(programRunFallback.get(code.toUpperCase())!.toFixed(2));
      }

      const attainedPercent =
        attainedScore !== null ? Number(((attainedScore / 3.0) * 100).toFixed(1)) : null;

      const status: 'MET' | 'GAP' | 'PENDING' =
        attainedScore === null ? 'PENDING' : attainedScore >= target ? 'MET' : 'GAP';

      return {
        id,
        code,
        type,
        title,
        target,
        attainedScore,
        attainedPercent,
        mappedCoursesCount: byCourse.size,
        status,
        contributingCourses,
      };
    };

    for (const prog of programs) {
      for (const po of prog.programOutcomes) {
        poRows.push(
          buildOutcomeRow(po.id, po.code, 'PO', po.title, po.targetScore, po.coPoMappings)
        );
      }
      for (const pso of prog.programSpecificOutcomes) {
        psoRows.push(
          buildOutcomeRow(pso.id, pso.code, 'PSO', pso.title, pso.targetScore, pso.coPsoMappings)
        );
      }
    }

    poRows.sort((a, b) => numericCodeSort(a.code, b.code));
    psoRows.sort((a, b) => numericCodeSort(a.code, b.code));

    const outcomes = [...poRows, ...psoRows];
    const evaluated = outcomes.filter((o) => o.attainedScore !== null);
    const overallAvgScore =
      evaluated.length > 0
        ? Number(
            (
              evaluated.reduce((s, o) => s + (o.attainedScore || 0), 0) / evaluated.length
            ).toFixed(2)
          )
        : 0;

    return NextResponse.json({
      success: true,
      departmentId: targetDepartmentId,
      summary: {
        totalOutcomes: outcomes.length,
        metCount: outcomes.filter((o) => o.status === 'MET').length,
        gapCount: outcomes.filter((o) => o.status === 'GAP').length,
        pendingCount: outcomes.filter((o) => o.status === 'PENDING').length,
        targetBenchmark: 2.0,
        overallAvgScore,
      },
      outcomes,
    });
  } catch (error) {
    console.error('HOD SAR Matrix API error:', error);
    return NextResponse.json(
      { error: 'Failed to load NBA SAR Criterion 3 compliance matrix' },
      { status: 500 }
    );
  }
}
