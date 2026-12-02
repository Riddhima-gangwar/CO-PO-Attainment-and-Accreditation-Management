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

    const [students, openDirectiveLogs] = await Promise.all([
      prisma.student.findMany({
        where: {
          departmentId: targetDepartmentId,
          status: 'ACTIVE',
        },
        include: {
          enrollments: {
            include: {
              courseOffering: {
                select: { section: true, semester: true },
              },
            },
            take: 1,
          },
          studentMarks: {
            where: { status: 'PRESENT' },
            include: {
              question: {
                include: {
                  courseOutcome: { select: { code: true } },
                  assessment: {
                    include: {
                      courseOffering: {
                        include: {
                          course: { select: { id: true, code: true, name: true } },
                          faculty: { select: { id: true, fullName: true } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { rollNumber: 'asc' },
      }),
      prisma.auditLog.findMany({
        where: {
          action: 'ISSUE_CQI_DIRECTIVE',
          entityType: 'DEPARTMENT',
          entityId: targetDepartmentId,
        },
        select: { details: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const activeDirectives = openDirectiveLogs
      .map((l) => {
        try {
          return l.details ? JSON.parse(l.details) : null;
        } catch {
          return null;
        }
      })
      .filter((d): d is Record<string, any> => Boolean(d && d.status !== 'RESOLVED'));

    const atRiskList: Array<{
      studentId: string;
      rollNumber: string;
      fullName: string;
      semester: number;
      section: string;
      overallPercent: number;
      riskLevel: 'CRITICAL' | 'AT_RISK';
      weakestCourses: Array<{
        courseId: string;
        courseCode: string;
        facultyId: string | null;
        facultyName: string;
        percent: number;
      }>;
      laggingCos: Array<{
        courseCode: string;
        coCode: string;
        percent: number;
      }>;
      hasActiveIntervention: boolean;
    }> = [];

    for (const student of students) {
      if (student.studentMarks.length === 0) continue;

      let totalScored = 0;
      let totalMax = 0;

      const courseAgg = new Map<
        string,
        {
          courseId: string;
          courseCode: string;
          facultyId: string | null;
          facultyName: string;
          scored: number;
          max: number;
        }
      >();

      const coAgg = new Map<
        string,
        { courseCode: string; coCode: string; scored: number; max: number }
      >();

      for (const mark of student.studentMarks) {
        const max = mark.question.maxMarks || 0;
        const scored = mark.marksObtained;
        totalScored += scored;
        totalMax += max;

        const offering = mark.question.assessment.courseOffering;
        const course = offering.course;
        const faculty = offering.faculty;

        const cEntry = courseAgg.get(course.id) || {
          courseId: course.id,
          courseCode: course.code,
          facultyId: faculty?.id || null,
          facultyName: faculty?.fullName || 'Course Faculty',
          scored: 0,
          max: 0,
        };
        cEntry.scored += scored;
        cEntry.max += max;
        courseAgg.set(course.id, cEntry);

        if (mark.question.courseOutcome) {
          const coCode = mark.question.courseOutcome.code;
          const key = `${course.code}::${coCode}`;
          const coEntry = coAgg.get(key) || {
            courseCode: course.code,
            coCode,
            scored: 0,
            max: 0,
          };
          coEntry.scored += scored;
          coEntry.max += max;
          coAgg.set(key, coEntry);
        }
      }

      if (totalMax === 0) continue;

      const overallPercent = Number(((totalScored / totalMax) * 100).toFixed(1));

      const allCos = Array.from(coAgg.values())
        .filter((c) => c.max > 0)
        .map((c) => ({
          courseCode: c.courseCode,
          coCode: c.coCode,
          percent: Number(((c.scored / c.max) * 100).toFixed(1)),
        }))
        .sort((a, b) => a.percent - b.percent);

      const laggingCos = allCos.filter((c) => c.percent < 60);
      const hasSevereCoGap = allCos.some((c) => c.percent < 50);

      if (overallPercent >= 60 && !hasSevereCoGap) {
        continue;
      }

      const weakestCourses = Array.from(courseAgg.values())
        .filter((c) => c.max > 0)
        .map((c) => ({
          courseId: c.courseId,
          courseCode: c.courseCode,
          facultyId: c.facultyId,
          facultyName: c.facultyName,
          percent: Number(((c.scored / c.max) * 100).toFixed(1)),
        }))
        .sort((a, b) => a.percent - b.percent);

      const riskLevel: 'CRITICAL' | 'AT_RISK' = overallPercent < 45 ? 'CRITICAL' : 'AT_RISK';

      const hasActiveIntervention = activeDirectives.some((d) => {
        if (d.studentId && d.studentId === student.id) return true;
        const dirCourse = String(d.courseCode || '').toUpperCase();
        const dirCo = d.coCode ? String(d.coCode).toUpperCase() : null;
        if (!dirCourse) return false;
        return laggingCos.some(
          (lc) =>
            lc.courseCode.toUpperCase() === dirCourse &&
            (!dirCo || lc.coCode.toUpperCase() === dirCo)
        );
      });

      const primarySection = student.enrollments[0]?.courseOffering.section || '—';

      atRiskList.push({
        studentId: student.id,
        rollNumber: student.rollNumber,
        fullName: student.fullName,
        semester: student.currentSemester,
        section: primarySection,
        overallPercent,
        riskLevel,
        weakestCourses,
        laggingCos,
        hasActiveIntervention,
      });
    }

    return NextResponse.json({
      success: true,
      departmentId: targetDepartmentId,
      students: atRiskList,
    });
  } catch (error) {
    console.error('HOD At-Risk API error:', error);
    return NextResponse.json(
      { error: 'Failed to load at-risk students watchlist' },
      { status: 500 }
    );
  }
}
