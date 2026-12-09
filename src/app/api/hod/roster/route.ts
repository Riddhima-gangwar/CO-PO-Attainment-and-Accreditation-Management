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

    const offerings = await prisma.courseOffering.findMany({
      where: {
        course: { program: { departmentId: targetDepartmentId } },
        status: { in: ['ACTIVE', 'MARKS_LOCKED', 'COMPLETED'] },
      },
      include: {
        course: {
          include: {
            courseOutcomes: {
              orderBy: { code: 'asc' },
              select: {
                id: true,
                code: true,
                bloomLevel: true,
                description: true,
              },
            },
          },
        },
        faculty: {
          select: { id: true, fullName: true, email: true },
        },
        assessments: {
          select: {
            _count: { select: { questions: true } },
          },
        },
        studentMarks: {
          where: { status: 'PRESENT' },
          select: {
            marksObtained: true,
            question: {
              select: {
                maxMarks: true,
                courseOutcomeId: true,
              },
            },
          },
        },
        attainmentRuns: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: {
            enrollments: true,
            studentMarks: true,
          },
        },
      },
      orderBy: [
        { course: { code: 'asc' } },
        { section: 'asc' },
      ],
    });

    const roster = offerings.map((off) => {
      const enrolledCount = off._count.enrollments;
      const totalQuestions = off.assessments.reduce((sum, a) => sum + a._count.questions, 0);
      const expectedMarks = enrolledCount * totalQuestions;
      const marksCompletionPercent =
        expectedMarks > 0
          ? Math.min(100, Math.round((off._count.studentMarks / expectedMarks) * 100))
          : 0;

      // Parse latest AttainmentRun coResults if present
      const latestRun = off.attainmentRuns[0];
      const runCoMap = new Map<string, number>();
      if (latestRun?.resultsPayload) {
        try {
          const parsed = JSON.parse(latestRun.resultsPayload);
          const coList = Array.isArray(parsed?.summary?.coResults)
            ? parsed.summary.coResults
            : Array.isArray(parsed?.coResults)
              ? parsed.coResults
              : Array.isArray(parsed?.coAttainments)
                ? parsed.coAttainments
                : [];
          for (const item of coList) {
            const code = String(item.coCode || item.code || '').toUpperCase();
            if (!code) continue;
            let pct: number | null = null;
            if (typeof item.percentage === 'number') {
              pct = item.percentage;
            } else if (typeof item.finalAttainment === 'number') {
              pct = Number(((item.finalAttainment / 3.0) * 100).toFixed(1));
            } else if (typeof item.score === 'number') {
              pct = Number(((item.score / 3.0) * 100).toFixed(1));
            }
            if (pct !== null) {
              runCoMap.set(code, pct);
            }
          }
        } catch {
          // Ignore malformed JSON payload and fall back to StudentMark aggregation
        }
      }

      // Fallback aggregation from StudentMark per CO
      const markAggByCoId = new Map<string, { scored: number; max: number }>();
      for (const m of off.studentMarks) {
        const coId = m.question.courseOutcomeId;
        if (!coId) continue;
        const curr = markAggByCoId.get(coId) || { scored: 0, max: 0 };
        curr.scored += m.marksObtained;
        curr.max += m.question.maxMarks || 0;
        markAggByCoId.set(coId, curr);
      }

      const coBreakdown = off.course.courseOutcomes.slice(0, 5).map((co) => {
        let attainmentPercent: number | null = runCoMap.get(co.code.toUpperCase()) ?? null;
        if (attainmentPercent === null) {
          const agg = markAggByCoId.get(co.id);
          if (agg && agg.max > 0) {
            attainmentPercent = Number(((agg.scored / agg.max) * 100).toFixed(1));
          }
        }
        const status: 'MET' | 'GAP' | 'PENDING' =
          attainmentPercent === null
            ? 'PENDING'
            : attainmentPercent >= 80
              ? 'MET'
              : 'GAP';

        return {
          id: co.id,
          code: co.code,
          bloomLevel: co.bloomLevel,
          description: co.description,
          attainmentPercent,
          status,
        };
      });

      const overallAttainmentPercent = latestRun
        ? Number(((latestRun.overallScore / 3.0) * 100).toFixed(1))
        : null;

      let overallStatus: 'MET' | 'GAP' | 'PENDING' = 'PENDING';
      if (overallAttainmentPercent !== null) {
        overallStatus = overallAttainmentPercent >= 80 ? 'MET' : 'GAP';
      } else if (coBreakdown.some((c) => c.status === 'GAP')) {
        overallStatus = 'GAP';
      } else if (
        coBreakdown.length > 0 &&
        coBreakdown.every((c) => c.status === 'MET')
      ) {
        overallStatus = 'MET';
      }

      const totalScored = off.studentMarks.reduce((s, m) => s + m.marksObtained, 0);
      const totalMax = off.studentMarks.reduce((s, m) => s + (m.question?.maxMarks || 0), 0);
      const sectionAvgPct = totalMax > 0 ? Math.round((totalScored / totalMax) * 1000) / 10 : null;

      return {
        offeringId: off.id,
        course: {
          id: off.course.id,
          code: off.course.code,
          title: off.course.name,
          semester: off.course.semester,
          credits: off.course.credits,
        },
        section: off.section,
        academicYear: off.academicYear,
        faculty: off.faculty
          ? {
              id: off.faculty.id,
              fullName: off.faculty.fullName,
              email: off.faculty.email,
            }
          : null,
        enrolledCount,
        marksCompletionPercent,
        overallAttainmentPercent,
        sectionAvgPct,
        overallStatus,
        coBreakdown,
      };
    });

    // Build faculty performance & load metrics for HOD allotment context
    const deptFaculty = await prisma.user.findMany({
      where: {
        departmentId: targetDepartmentId,
        role: { in: ['FACULTY', 'HOD'] },
        status: 'ACTIVE',
      },
      select: { id: true, fullName: true, email: true, role: true },
      orderBy: { fullName: 'asc' },
    });

    const facultyList = deptFaculty.map((f) => {
      const assigned = roster.filter((r) => r.faculty?.id === f.id);
      const attValues = assigned
        .map((r) => r.overallAttainmentPercent)
        .filter((v): v is number => typeof v === 'number');
      const avgAttainment =
        attValues.length > 0
          ? Math.round((attValues.reduce((a, b) => a + b, 0) / attValues.length) * 10) / 10
          : null;
      const totalStudents = assigned.reduce((s, r) => s + r.enrolledCount, 0);
      return {
        id: f.id,
        fullName: f.fullName,
        email: f.email,
        role: f.role,
        sectionsAssigned: assigned.length,
        totalStudents,
        avgAttainment,
      };
    });

    return NextResponse.json({
      success: true,
      departmentId: targetDepartmentId,
      roster,
      facultyList,
    });
  } catch (error) {
    console.error('HOD Roster API error:', error);
    return NextResponse.json(
      { error: 'Failed to load faculty teaching roster' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin && user.role !== 'HOD') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const offeringId = typeof body?.offeringId === 'string' ? body.offeringId.trim() : '';
    const facultyId = typeof body?.facultyId === 'string' ? body.facultyId.trim() : '';
    if (!offeringId || !facultyId) {
      return NextResponse.json({ error: 'offeringId and facultyId are required' }, { status: 400 });
    }

    const updated = await prisma.courseOffering.update({
      where: { id: offeringId },
      data: { facultyId },
      include: {
        faculty: { select: { id: true, fullName: true, email: true } },
      },
    });

    return NextResponse.json({
      success: true,
      offeringId: updated.id,
      faculty: updated.faculty,
    });
  } catch (error) {
    console.error('HOD Faculty Allotment PATCH error:', error);
    return NextResponse.json({ error: 'Failed to allot faculty' }, { status: 500 });
  }
}
