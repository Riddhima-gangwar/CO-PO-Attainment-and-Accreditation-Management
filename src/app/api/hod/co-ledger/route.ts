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

    const [courseOutcomes, cqiLogs] = await Promise.all([
      prisma.courseOutcome.findMany({
        where: {
          course: {
            program: { departmentId: targetDepartmentId },
            status: 'ACTIVE',
          },
        },
        include: {
          course: {
            include: {
              offerings: {
                where: { status: { in: ['ACTIVE', 'MARKS_LOCKED', 'COMPLETED'] } },
                include: {
                  faculty: { select: { fullName: true } },
                  attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
                },
                orderBy: { section: 'asc' },
              },
            },
          },
          assessmentQuestions: {
            include: {
              assessment: { select: { type: true } },
              studentMarks: {
                where: { status: 'PRESENT' },
                select: { marksObtained: true },
              },
            },
          },
        },
        orderBy: [
          { course: { code: 'asc' } },
          { code: 'asc' },
        ],
      }),
      prisma.auditLog.findMany({
        where: {
          action: { in: ['ISSUE_CQI_DIRECTIVE', 'CQI_DIRECTIVE'] },
        },
        select: { details: true, entityId: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    const ledger = courseOutcomes.map((co) => {
      const primaryOffering = co.course.offerings[0] || null;
      const section = primaryOffering?.section || '—';
      const facultyName = primaryOffering?.faculty?.fullName || 'Unassigned';

      // 1. Check AttainmentRun coResults first
      let directPercent: number | null = null;
      let indirectPercent: number | null = null;
      let finalPercent: number | null = null;
      let ciePercent: number | null = null;
      let seePercent: number | null = null;

      for (const off of co.course.offerings) {
        const latestRun = off.attainmentRuns[0];
        if (!latestRun?.resultsPayload) continue;
        try {
          const parsed = JSON.parse(latestRun.resultsPayload);
          const coList = Array.isArray(parsed?.summary?.coResults)
            ? parsed.summary.coResults
            : Array.isArray(parsed?.coResults)
              ? parsed.coResults
              : [];
          const match = coList.find(
            (item: any) => String(item.coCode || item.code || '').toUpperCase() === co.code.toUpperCase()
          );
          if (match) {
            if (typeof match.directAttainment === 'number') {
              directPercent = Number(((match.directAttainment / 3.0) * 100).toFixed(1));
            }
            if (typeof match.indirectAttainment === 'number') {
              indirectPercent = Number(((match.indirectAttainment / 3.0) * 100).toFixed(1));
            }
            if (typeof match.finalAttainment === 'number') {
              finalPercent = Number(((match.finalAttainment / 3.0) * 100).toFixed(1));
            }
            if (typeof match.cieLevel === 'number') {
              ciePercent = Number(((match.cieLevel / 3.0) * 100).toFixed(1));
            }
            if (typeof match.seeLevel === 'number') {
              seePercent = Number(((match.seeLevel / 3.0) * 100).toFixed(1));
            }
            break;
          }
        } catch {
          // Ignore invalid JSON payload
        }
      }

      // 2. Fallback to StudentMark aggregation across CIE & SEE questions mapped to this CO
      if (finalPercent === null && co.assessmentQuestions.length > 0) {
        let cieScored = 0, cieMax = 0;
        let seeScored = 0, seeMax = 0;

        for (const q of co.assessmentQuestions) {
          if (q.studentMarks.length === 0) continue;
          const sumScored = q.studentMarks.reduce((s, m) => s + m.marksObtained, 0);
          const sumMax = q.studentMarks.length * (q.maxMarks || 0);
          if (q.assessment.type.toUpperCase() === 'SEE') {
            seeScored += sumScored;
            seeMax += sumMax;
          } else {
            cieScored += sumScored;
            cieMax += sumMax;
          }
        }

        if (cieMax > 0) ciePercent = Number(((cieScored / cieMax) * 100).toFixed(1));
        if (seeMax > 0) seePercent = Number(((seeScored / seeMax) * 100).toFixed(1));

        if (ciePercent !== null && seePercent !== null) {
          directPercent = Number((0.4 * ciePercent + 0.6 * seePercent).toFixed(1));
        } else if (ciePercent !== null) {
          directPercent = ciePercent;
        } else if (seePercent !== null) {
          directPercent = seePercent;
        }

        if (directPercent !== null) {
          finalPercent =
            indirectPercent !== null
              ? Number((0.8 * directPercent + 0.2 * indirectPercent).toFixed(1))
              : directPercent;
        }
      }

      const attainmentLevel: 'L3' | 'L2' | 'L1' | 'L0' | 'PENDING' =
        finalPercent === null
          ? 'PENDING'
          : finalPercent >= 80
            ? 'L3'
            : finalPercent >= 70
              ? 'L2'
              : finalPercent >= 60
                ? 'L1'
                : 'L0';

      const status: 'MET' | 'GAP' | 'PENDING' =
        finalPercent === null ? 'PENDING' : finalPercent >= 80 ? 'MET' : 'GAP';

      let rootCauseTag = 'Target Met';
      if (status === 'PENDING') {
        rootCauseTag = 'Marks Incomplete';
      } else if (status === 'GAP') {
        if (seePercent !== null && seePercent < 60) {
          rootCauseTag = 'Low SEE Score';
        } else if (ciePercent !== null && ciePercent < 60) {
          rootCauseTag = 'CIE Gap';
        } else if (indirectPercent === null) {
          rootCauseTag = 'Exit Survey Pending';
        } else {
          rootCauseTag = 'Below 80% Target';
        }
      }

      const hasActiveCqi = cqiLogs.some((log) => {
        if (log.entityId === co.id) return true;
        if (!log.details) return false;
        const text = log.details.toUpperCase();
        return text.includes(co.course.code.toUpperCase()) && text.includes(co.code.toUpperCase());
      });

      return {
        coId: co.id,
        coCode: co.code,
        bloomLevel: co.bloomLevel,
        courseCode: co.course.code,
        courseTitle: co.course.name,
        section,
        facultyName,
        directPercent,
        indirectPercent,
        finalPercent,
        attainmentLevel,
        status,
        rootCauseTag,
        hasActiveCqi,
      };
    });

    return NextResponse.json({
      success: true,
      departmentId: targetDepartmentId,
      ledger,
    });
  } catch (error) {
    console.error('HOD CO Ledger API error:', error);
    return NextResponse.json(
      { error: 'Failed to load Course Outcome ledger' },
      { status: 500 }
    );
  }
}
