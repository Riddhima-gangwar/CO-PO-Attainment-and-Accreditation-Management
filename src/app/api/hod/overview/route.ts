import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin && user.role !== 'HOD') {
      return NextResponse.json(
        { error: 'Forbidden: HOD or Admin access required.' },
        { status: 403 }
      );
    }
    const { searchParams } = new URL(req.url);
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;

    // RBAC: Only ADMIN roles may switch departments via ?departmentId=; HODs are strictly scoped to their own departmentId.
    let targetDepartmentId: string | null = null;
    if (isAdmin && requestedDepartmentId) {
      targetDepartmentId = requestedDepartmentId;
    } else if (user.departmentId) {
      targetDepartmentId = user.departmentId;
    } else if (isAdmin) {
      const firstDept = await prisma.department.findFirst({
        where: {
          status: 'ACTIVE',
          ...(user.institutionId ? { institutionId: user.institutionId } : {}),
        },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      targetDepartmentId = firstDept?.id ?? null;
    }

    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    const department = await prisma.department.findUnique({
      where: { id: targetDepartmentId },
      include: {
        institution: { select: { id: true, name: true, code: true } },
        users: {
          where: { role: 'HOD', status: 'ACTIVE' },
          select: { id: true, fullName: true, email: true },
          take: 1,
        },
      },
    });

    if (!department) {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 });
    }

    // Fetch all core department data from Prisma in parallel
    const [
      totalStudents,
      activeCourses,
      courseOfferings,
      programs,
      attainmentRuns,
      programAttainmentRuns,
      departmentStudentsWithMarks,
      lockAuditLog,
      availableDepartments,
    ] = await Promise.all([
      prisma.student.count({
        where: { departmentId: targetDepartmentId, status: 'ACTIVE' },
      }),
      prisma.course.findMany({
        where: {
          program: { departmentId: targetDepartmentId },
          status: 'ACTIVE',
        },
        include: {
          courseOutcomes: {
            select: {
              id: true,
              code: true,
              _count: { select: { coPoMappings: true } },
            },
          },
          offerings: {
            select: { id: true, section: true, status: true },
          },
        },
      }),
      prisma.courseOffering.findMany({
        where: {
          course: { program: { departmentId: targetDepartmentId } },
          status: { in: ['ACTIVE', 'MARKS_LOCKED', 'COMPLETED'] },
        },
        select: {
          id: true,
          section: true,
          academicYear: true,
          semester: true,
          courseId: true,
          course: { select: { code: true, name: true } },
        },
      }),
      prisma.program.findMany({
        where: { departmentId: targetDepartmentId, status: 'ACTIVE' },
        select: {
          id: true,
          _count: {
            select: {
              programOutcomes: true,
              programSpecificOutcomes: true,
            },
          },
        },
      }),
      prisma.attainmentRun.findMany({
        where: {
          courseOffering: {
            course: { program: { departmentId: targetDepartmentId } },
          },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          courseOffering: {
            select: {
              id: true,
              courseId: true,
              section: true,
              course: { select: { code: true, name: true } },
            },
          },
        },
      }),
      prisma.programAttainmentRun.findMany({
        where: {
          program: { departmentId: targetDepartmentId },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.student.findMany({
        where: { departmentId: targetDepartmentId, status: 'ACTIVE' },
        select: {
          id: true,
          fullName: true,
          rollNumber: true,
          studentMarks: {
            where: { status: 'PRESENT' },
            select: {
              marksObtained: true,
              question: { select: { maxMarks: true } },
            },
          },
        },
      }),
      prisma.auditLog.findFirst({
        where: {
          action: { in: ['LOCK_DEPARTMENT_ATTAINMENT', 'LOCK_CO_ATTAINMENT', 'LOCK_PO_ATTAINMENT'] },
          OR: [
            { entityId: targetDepartmentId },
            { entityType: 'DEPARTMENT', entityId: targetDepartmentId },
          ],
        },
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true } },
        },
      }),
      isAdmin
        ? prisma.department.findMany({
            where: { status: 'ACTIVE' },
            orderBy: { name: 'asc' },
            select: {
              id: true,
              code: true,
              name: true,
              users: {
                where: { role: 'HOD', status: 'ACTIVE' },
                select: { fullName: true },
                take: 1,
              },
            },
          })
        : Promise.resolve([]),
    ]);

    // 1. Student Cohort KPI
    const activeCoursesCount = activeCourses.length;
    const totalCredits = activeCourses.reduce((sum, c) => sum + (c.credits || 0), 0);
    const activeSectionsCount = courseOfferings.length;

    // 2. Department Attainment KPI (latest AttainmentRun per courseOffering, fallback to ProgramAttainmentRun)
    const latestRunByOffering = new Map<string, (typeof attainmentRuns)[number]>();
    for (const run of attainmentRuns) {
      if (!latestRunByOffering.has(run.courseOfferingId)) {
        latestRunByOffering.set(run.courseOfferingId, run);
      }
    }
    const latestRuns = Array.from(latestRunByOffering.values());

    let avgScoreOutOf3 = 0;
    if (latestRuns.length > 0) {
      avgScoreOutOf3 =
        latestRuns.reduce((sum, r) => sum + r.overallScore, 0) / latestRuns.length;
    } else if (programAttainmentRuns.length > 0) {
      avgScoreOutOf3 =
        programAttainmentRuns.reduce((sum, r) => sum + r.overallPoScore, 0) /
        programAttainmentRuns.length;
    }

    const avgPercentage = Math.round((avgScoreOutOf3 / 3.0) * 1000) / 10;
    const benchmarkPercentage = 80.0;
    const benchmarkScore = 2.0;

    const coursesMetCount = latestRuns.filter(
      (r) => (r.overallScore / 3.0) * 100 >= benchmarkPercentage
    ).length;

    // 3. NBA SAR Criterion 3 Readiness KPI
    const offeringIdsWithAttainment = new Set(latestRuns.map((r) => r.courseOfferingId));
    let mappedCoursesCount = 0;
    let attainmentCoursesCount = 0;
    let sarReadyCoursesCount = 0;

    for (const course of activeCourses) {
      const hasMappedCo = course.courseOutcomes.some((co) => co._count.coPoMappings > 0);
      const hasAttainment = course.offerings.some((off) => offeringIdsWithAttainment.has(off.id));
      if (hasMappedCo) mappedCoursesCount += 1;
      if (hasAttainment) attainmentCoursesCount += 1;
      if (hasMappedCo && hasAttainment) sarReadyCoursesCount += 1;
    }

    const sarReadinessPercentage =
      activeCoursesCount > 0
        ? Math.round((sarReadyCoursesCount / activeCoursesCount) * 100)
        : 0;

    const poCount = programs.reduce((sum, p) => sum + p._count.programOutcomes, 0);
    const psoCount = programs.reduce((sum, p) => sum + p._count.programSpecificOutcomes, 0);

    // 4. CQI Alerts KPI (COs / offerings < 80% threshold OR students with < 60% marks)
    let laggingCoCount = 0;
    let lowestCourseDetail: string | null = null;
    let lowestCoursePercent = Infinity;

    for (const run of latestRuns) {
      const coursePct = Math.round((run.overallScore / 3.0) * 1000) / 10;
      if (coursePct < benchmarkPercentage && coursePct < lowestCoursePercent) {
        lowestCoursePercent = coursePct;
        lowestCourseDetail = `${run.courseOffering.course.code} ${run.courseOffering.course.name} (${coursePct}%)`;
      }

      // Inspect resultsPayload if structured with CO percentages/scores
      let countedFromPayload = false;
      try {
        const parsed = JSON.parse(run.resultsPayload || '{}');
        const coList = Array.isArray(parsed.coAttainments)
          ? parsed.coAttainments
          : Array.isArray(parsed.cos)
            ? parsed.cos
            : null;
        if (coList) {
          countedFromPayload = true;
          for (const co of coList) {
            const pct =
              typeof co.percentage === 'number'
                ? co.percentage
                : typeof co.attainedPercent === 'number'
                  ? co.attainedPercent
                  : typeof co.score === 'number'
                    ? (co.score / 3.0) * 100
                    : null;
            if (pct !== null && pct < benchmarkPercentage) {
              laggingCoCount += 1;
            }
          }
        }
      } catch {
        // Fallback below if resultsPayload is not CO-array JSON
      }

      if (!countedFromPayload && coursePct < benchmarkPercentage) {
        laggingCoCount += 1;
      }
    }

    let atRiskStudentsCount = 0;
    for (const student of departmentStudentsWithMarks) {
      if (student.studentMarks.length === 0) continue;
      const totalObtained = student.studentMarks.reduce((s, m) => s + m.marksObtained, 0);
      const totalMax = student.studentMarks.reduce((s, m) => s + (m.question.maxMarks || 0), 0);
      if (totalMax > 0 && (totalObtained / totalMax) * 100 < 60) {
        atRiskStudentsCount += 1;
      }
    }

    const totalCqiAlerts = laggingCoCount + atRiskStudentsCount;

    // 5. Lock status from DB (AttainmentRun / ProgramAttainmentRun / AuditLog)
    const latestLockedRun =
      latestRuns.find((r) => r.status === 'LOCKED') ||
      programAttainmentRuns.find((r) => r.status === 'LOCKED') ||
      null;

    const isLocked = Boolean(latestLockedRun || lockAuditLog);
    const lockedAt = lockAuditLog?.createdAt ?? latestLockedRun?.updatedAt ?? null;
    const lockedBy = lockAuditLog?.user?.fullName ?? null;

    const hodUser = department.users[0] ?? (user.role === 'HOD' ? user : null);

    return NextResponse.json({
      success: true,
      viewerRole: user.role,
      canSwitchDepartment: isAdmin,
      department: {
        id: department.id,
        name: department.name,
        code: department.code,
        school: department.institution?.name || 'Lovely Professional University',
        hodName: hodUser?.fullName || 'Head of Department',
        hodEmail: hodUser?.email || null,
      },
      availableDepartments: availableDepartments.map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        hodName: d.users[0]?.fullName || 'HOD',
      })),
      kpis: {
        studentCohort: {
          totalStudents,
          activeSections: activeSectionsCount,
          activeCourses: activeCoursesCount,
          totalCredits,
        },
        deptAttainment: {
          scoreOutOf3: Number(avgScoreOutOf3.toFixed(2)),
          percentage: avgPercentage,
          benchmarkPercentage,
          benchmarkScore,
          coursesMet: coursesMetCount,
          totalEvaluatedCourses: latestRuns.length,
        },
        sarReadiness: {
          percentage: sarReadinessPercentage,
          mappedCourses: mappedCoursesCount,
          attainmentCourses: attainmentCoursesCount,
          readyCourses: sarReadyCoursesCount,
          totalCourses: activeCoursesCount,
          poCount,
          psoCount,
        },
        cqiAlerts: {
          totalAlerts: totalCqiAlerts,
          laggingCoCount,
          atRiskStudentsCount,
          detail:
            lowestCourseDetail ||
            (atRiskStudentsCount > 0
              ? `${atRiskStudentsCount} student(s) below 60% threshold`
              : 'All evaluated COs & students above threshold'),
        },
      },
      isLocked,
      lockedAt,
      lockedBy,
    });
  } catch (error) {
    console.error('HOD Overview API error:', error);
    return NextResponse.json(
      { error: 'Failed to load department overview' },
      { status: 500 }
    );
  }
}
