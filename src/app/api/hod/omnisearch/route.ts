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
    const q = searchParams.get('q')?.trim() || '';
    const entityType = searchParams.get('entityType')?.toUpperCase() || null; // 'STUDENT' | 'FACULTY' | 'COURSE'
    const entityId = searchParams.get('id')?.trim() || null;
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;

    const targetDepartmentId = await resolveTargetDepartmentId(user, requestedDepartmentId);
    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    // -------------------------------------------------------------
    // MODE 1: TYPEAHEAD GROUPED SEARCH (Students, Faculty, Courses)
    // -------------------------------------------------------------
    if (q && !entityId) {
      const [matchedStudents, matchedFaculty, matchedCourses] = await Promise.all([
        prisma.student.findMany({
          where: {
            departmentId: targetDepartmentId,
            status: 'ACTIVE',
            OR: [
              { rollNumber: { contains: q } },
              { registerNumber: { contains: q } },
              { fullName: { contains: q } },
            ],
          },
          include: {
            enrollments: {
              include: {
                courseOffering: {
                  select: {
                    id: true,
                    section: true,
                    semester: true,
                    course: { select: { code: true, name: true } },
                  },
                },
              },
            },
            studentMarks: {
              where: { status: 'PRESENT' },
              select: {
                courseOfferingId: true,
                marksObtained: true,
                question: { select: { maxMarks: true } },
              },
            },
          },
          take: 5,
        }),
        prisma.user.findMany({
          where: {
            role: 'FACULTY',
            status: 'ACTIVE',
            AND: [
              {
                OR: [
                  { departmentId: targetDepartmentId },
                  {
                    taughtOfferings: {
                      some: { course: { program: { departmentId: targetDepartmentId } } },
                    },
                  },
                ],
              },
              {
                OR: [{ fullName: { contains: q } }, { email: { contains: q } }],
              },
            ],
          },
          include: {
            taughtOfferings: {
              where: { course: { program: { departmentId: targetDepartmentId } } },
              include: {
                course: { select: { code: true, name: true } },
                assessments: {
                  select: { _count: { select: { questions: true } } },
                },
                _count: { select: { enrollments: true, studentMarks: true } },
                attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
              },
            },
          },
          take: 5,
        }),
        prisma.course.findMany({
          where: {
            program: { departmentId: targetDepartmentId },
            status: 'ACTIVE',
            OR: [{ code: { contains: q } }, { name: { contains: q } }],
          },
          include: {
            _count: { select: { courseOutcomes: true } },
            offerings: {
              include: {
                faculty: { select: { fullName: true } },
                attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
              },
            },
          },
          take: 5,
        }),
      ]);

      const students = matchedStudents.map((s) => {
        const totalScored = s.studentMarks.reduce((acc, m) => acc + m.marksObtained, 0);
        const totalMax = s.studentMarks.reduce((acc, m) => acc + (m.question.maxMarks || 0), 0);
        const overallMarksPercent =
          totalMax > 0 ? Number(((totalScored / totalMax) * 100).toFixed(1)) : null;

        const courseBreakdown = s.enrollments.map((enr) => {
          const marksForCourse = s.studentMarks.filter(
            (m) => m.courseOfferingId === enr.courseOfferingId
          );
          const cScored = marksForCourse.reduce((acc, m) => acc + m.marksObtained, 0);
          const cMax = marksForCourse.reduce((acc, m) => acc + (m.question.maxMarks || 0), 0);
          return {
            courseCode: enr.courseOffering.course.code,
            courseName: enr.courseOffering.course.name,
            section: enr.courseOffering.section,
            percentage: cMax > 0 ? Number(((cScored / cMax) * 100).toFixed(1)) : null,
          };
        });

        const primarySection = s.enrollments[0]?.courseOffering.section || '—';
        return {
          type: 'STUDENT' as const,
          id: s.id,
          rollNumber: s.rollNumber,
          registrationNo: s.registerNumber,
          fullName: s.fullName,
          semester: s.currentSemester,
          section: primarySection,
          overallMarksPercent,
          isAtRisk: overallMarksPercent !== null && overallMarksPercent < 60,
          courseBreakdown,
        };
      });

      const faculty = matchedFaculty.map((f) => {
        let totalExpectedMarks = 0;
        let totalEnteredMarks = 0;
        const attainmentPercentages: number[] = [];

        const assignedCourses = f.taughtOfferings.map((off) => {
          const totalQuestions = off.assessments.reduce((sum, a) => sum + a._count.questions, 0);
          const expected = off._count.enrollments * totalQuestions;
          const entered = off._count.studentMarks;
          totalExpectedMarks += expected;
          totalEnteredMarks += entered;

          const latestRun = off.attainmentRuns[0];
          const attainmentPct = latestRun
            ? Number(((latestRun.overallScore / 3.0) * 100).toFixed(1))
            : null;
          if (attainmentPct !== null) attainmentPercentages.push(attainmentPct);

          return {
            offeringId: off.id,
            courseCode: off.course.code,
            courseName: off.course.name,
            section: off.section,
            semester: off.semester,
            attainmentPercent: attainmentPct,
          };
        });

        const marksCompletionPercent =
          totalExpectedMarks > 0
            ? Math.min(100, Math.round((totalEnteredMarks / totalExpectedMarks) * 100))
            : 0;
        const avgCoAttainment =
          attainmentPercentages.length > 0
            ? Number(
                (
                  attainmentPercentages.reduce((a, b) => a + b, 0) / attainmentPercentages.length
                ).toFixed(1)
              )
            : null;

        return {
          type: 'FACULTY' as const,
          id: f.id,
          fullName: f.fullName,
          email: f.email,
          assignedCourses,
          marksCompletionPercent,
          avgCoAttainment,
          status:
            avgCoAttainment === null
              ? 'PENDING'
              : avgCoAttainment >= 80
                ? 'MET'
                : 'GAP',
        };
      });

      const courses = matchedCourses.map((c) => {
        const runs = c.offerings
          .map((o) => o.attainmentRuns[0])
          .filter((r): r is NonNullable<typeof r> => Boolean(r));
        const latestScore =
          runs.length > 0
            ? Number((runs.reduce((s, r) => s + r.overallScore, 0) / runs.length).toFixed(2))
            : null;
        const attainmentPercent =
          latestScore !== null ? Number(((latestScore / 3.0) * 100).toFixed(1)) : null;

        return {
          type: 'COURSE' as const,
          id: c.id,
          code: c.code,
          title: c.name,
          credits: c.credits,
          semester: c.semester,
          mappedCoCount: c._count.courseOutcomes,
          latestScore,
          attainmentPercent,
          status:
            attainmentPercent === null
              ? 'PENDING'
              : attainmentPercent >= 80
                ? 'MET'
                : 'GAP',
        };
      });

      return NextResponse.json({
        success: true,
        departmentId: targetDepartmentId,
        students,
        faculty,
        courses,
      });
    }

    // -------------------------------------------------------------
    // MODE 2A: STUDENT 360° OUTCOME DOSSIER (Strictly Dept-Scoped)
    // -------------------------------------------------------------
    if (entityType === 'STUDENT' && entityId) {
      const student = await prisma.student.findFirst({
        where: {
          departmentId: targetDepartmentId,
          OR: [{ id: entityId }, { rollNumber: entityId }, { registerNumber: entityId }],
        },
        include: {
          department: { include: { institution: true } },
          enrollments: {
            include: {
              courseOffering: {
                include: {
                  course: {
                    include: {
                      courseOutcomes: {
                        include: {
                          coPoMappings: { include: { programOutcome: true } },
                          coPsoMappings: { include: { programSpecificOutcome: true } },
                        },
                      },
                    },
                  },
                  faculty: { select: { fullName: true, email: true } },
                },
              },
            },
          },
          studentMarks: {
            where: { status: 'PRESENT' },
            include: {
              question: {
                include: {
                  assessment: true,
                  courseOutcome: true,
                },
              },
            },
          },
        },
      });

      if (!student) {
        return NextResponse.json({ error: 'Student not found in your department' }, { status: 404 });
      }

      let grandScored = 0;
      let grandMax = 0;
      let totalCosEvaluated = 0;
      let totalCosMet = 0;

      const semesterGroups: Record<number, any> = {};
      const poScores: Record<string, { code: string; title: string; weightedSum: number; weightSum: number }> = {};

      for (const enrollment of student.enrollments) {
        const offering = enrollment.courseOffering;
        const sem = offering.semester;

        if (!semesterGroups[sem]) {
          semesterGroups[sem] = {
            semester: sem,
            academicYear: offering.academicYear,
            courses: [],
          };
        }

        const courseMarks = student.studentMarks.filter(
          (m) => m.courseOfferingId === offering.id
        );

        let ia1Scored = 0, ia1Max = 0;
        let ia2Scored = 0, ia2Max = 0;
        let casScored = 0, casMax = 0;
        let seeScored = 0, seeMax = 0;
        let cScored = 0, cMax = 0;

        const coMap: Record<string, { code: string; description: string; bloomLevel: string; scored: number; max: number }> = {};
        for (const co of offering.course.courseOutcomes) {
          coMap[co.id] = {
            code: co.code,
            description: co.description,
            bloomLevel: co.bloomLevel,
            scored: 0,
            max: 0,
          };
        }

        for (const m of courseMarks) {
          const aCode = m.question.assessment.code.toUpperCase();
          const aType = m.question.assessment.type.toUpperCase();
          const pts = m.marksObtained;
          const max = m.question.maxMarks;

          cScored += pts;
          cMax += max;
          grandScored += pts;
          grandMax += max;

          if (aCode === 'IA1' || aCode.includes('IA-1')) {
            ia1Scored += pts;
            ia1Max += max;
          } else if (aCode === 'IA2' || aCode.includes('IA-2')) {
            ia2Scored += pts;
            ia2Max += max;
          } else if (aType === 'SEE') {
            seeScored += pts;
            seeMax += max;
          } else {
            casScored += pts;
            casMax += max;
          }

          if (m.question.courseOutcomeId && coMap[m.question.courseOutcomeId]) {
            coMap[m.question.courseOutcomeId].scored += pts;
            coMap[m.question.courseOutcomeId].max += max;
          }
        }

        const coursePercentage = cMax > 0 ? Number(((cScored / cMax) * 100).toFixed(1)) : null;

        const coDetails = Object.entries(coMap).map(([coId, info]) => {
          const pct = info.max > 0 ? Number(((info.scored / info.max) * 100).toFixed(1)) : null;
          if (pct !== null) {
            totalCosEvaluated += 1;
            if (pct >= 60) totalCosMet += 1;

            const coRecord = offering.course.courseOutcomes.find((c) => c.id === coId);
            if (coRecord) {
              for (const map of coRecord.coPoMappings) {
                if (map.correlationLevel > 0) {
                  const key = map.programOutcome.code;
                  if (!poScores[key]) {
                    poScores[key] = {
                      code: key,
                      title: map.programOutcome.title,
                      weightedSum: 0,
                      weightSum: 0,
                    };
                  }
                  poScores[key].weightedSum += pct * map.correlationLevel;
                  poScores[key].weightSum += map.correlationLevel;
                }
              }
            }
          }
          return {
            coCode: info.code,
            description: info.description,
            bloomLevel: info.bloomLevel,
            percentage: pct,
            status: pct === null ? 'PENDING' : pct >= 60 ? 'MET' : 'GAP',
          };
        });

        const metInCourse = coDetails.filter((c) => c.status === 'MET').length;
        const evalInCourse = coDetails.filter((c) => c.percentage !== null).length;

        semesterGroups[sem].courses.push({
          courseCode: offering.course.code,
          courseName: offering.course.name,
          section: offering.section,
          instructor: offering.faculty?.fullName || 'Unassigned',
          marks: {
            ia1: ia1Max > 0 ? `${ia1Scored}/${ia1Max}` : '—',
            ia2: ia2Max > 0 ? `${ia2Scored}/${ia2Max}` : '—',
            cas: casMax > 0 ? `${casScored}/${casMax}` : '—',
            see: seeMax > 0 ? `${seeScored}/${seeMax}` : '—',
            percentage: coursePercentage,
          },
          coSummary: evalInCourse > 0 ? `${metInCourse}/${evalInCourse} COs Met` : 'Pending Marks',
          coDetails,
        });
      }

      const overallMarksPercent =
        grandMax > 0 ? Number(((grandScored / grandMax) * 100).toFixed(1)) : null;
      const isAtRisk = overallMarksPercent !== null && overallMarksPercent < 60;

      const poLedger = Object.values(poScores)
        .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
        .map((p) => {
          const pct = Number((p.weightedSum / p.weightSum).toFixed(1));
          return {
            code: p.code,
            title: p.title,
            percentage: pct,
            status: pct >= 60 ? 'MET' : 'GAP',
          };
        });

      return NextResponse.json({
        success: true,
        entityType: 'STUDENT',
        student: {
          id: student.id,
          uid: student.rollNumber,
          registerNumber: student.registerNumber,
          fullName: student.fullName,
          email: student.email,
          batch: student.batch,
          currentSemester: student.currentSemester,
          department: student.department.name,
          overallMarksPercent,
          isAtRisk,
          coSummary:
            totalCosEvaluated > 0 ? `${totalCosMet}/${totalCosEvaluated} COs Met` : 'No COs Evaluated',
        },
        semesters: Object.values(semesterGroups).sort(
          (a: any, b: any) => b.semester - a.semester
        ),
        poLedger,
      });
    }

    // -------------------------------------------------------------
    // MODE 2B: FACULTY 360° TEACHING PORTFOLIO (Strictly Dept-Scoped)
    // -------------------------------------------------------------
    if (entityType === 'FACULTY' && entityId) {
      const faculty = await prisma.user.findFirst({
        where: {
          id: entityId,
          role: { in: ['FACULTY', 'HOD', 'PROGRAM_COORDINATOR'] },
          OR: [
            { departmentId: targetDepartmentId },
            { taughtOfferings: { some: { course: { program: { departmentId: targetDepartmentId } } } } },
          ],
        },
        include: {
          department: { select: { name: true, code: true } },
          taughtOfferings: {
            where: { course: { program: { departmentId: targetDepartmentId } } },
            include: {
              course: true,
              assessments: { select: { _count: { select: { questions: true } } } },
              _count: { select: { enrollments: true, studentMarks: true, assessments: true } },
              attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
            orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }],
          },
        },
      });

      if (!faculty) {
        return NextResponse.json({ error: 'Faculty member not found in your department' }, { status: 404 });
      }

      let totalStudents = 0;
      let totalExpectedMarks = 0;
      let totalEnteredMarks = 0;
      const attainmentValues: number[] = [];

      const offerings = faculty.taughtOfferings.map((o) => {
        const totalQuestions = o.assessments.reduce((sum, a) => sum + a._count.questions, 0);
        const expected = o._count.enrollments * totalQuestions;
        const entered = o._count.studentMarks;
        totalStudents += o._count.enrollments;
        totalExpectedMarks += expected;
        totalEnteredMarks += entered;

        const completionPct =
          expected > 0 ? Math.min(100, Math.round((entered / expected) * 100)) : 0;

        const run = o.attainmentRuns[0];
        const overallScore = run ? run.overallScore : null;
        const attainmentPct =
          overallScore !== null ? Number(((overallScore / 3.0) * 100).toFixed(1)) : null;
        if (attainmentPct !== null) attainmentValues.push(attainmentPct);

        return {
          offeringId: o.id,
          courseCode: o.course.code,
          courseName: o.course.name,
          academicYear: o.academicYear,
          semester: o.semester,
          section: o.section,
          credits: o.course.credits,
          studentCount: o._count.enrollments,
          assessmentsCount: o._count.assessments,
          marksCompletionPercent: completionPct,
          overallScore,
          overallAttainment: attainmentPct,
          status:
            attainmentPct === null ? 'PENDING' : attainmentPct >= 80 ? 'MET' : 'GAP',
        };
      });

      const overallMarksCompletion =
        totalExpectedMarks > 0
          ? Math.min(100, Math.round((totalEnteredMarks / totalExpectedMarks) * 100))
          : 0;
      const avgCourseAttainment =
        attainmentValues.length > 0
          ? Number((attainmentValues.reduce((a, b) => a + b, 0) / attainmentValues.length).toFixed(1))
          : null;

      return NextResponse.json({
        success: true,
        entityType: 'FACULTY',
        faculty: {
          id: faculty.id,
          fullName: faculty.fullName,
          email: faculty.email,
          role: faculty.role,
          department: faculty.department?.name || 'Department',
          activeOfferingsCount: offerings.length,
          totalStudentsCount: totalStudents,
          marksCompletionPercent: overallMarksCompletion,
          avgCoAttainmentPercent: avgCourseAttainment,
          status:
            avgCourseAttainment === null
              ? 'PENDING'
              : avgCourseAttainment >= 80
                ? 'MET'
                : 'GAP',
        },
        offerings,
      });
    }

    // -------------------------------------------------------------
    // MODE 2C: COURSE 360° OUTCOME DOSSIER (Strictly Dept-Scoped)
    // -------------------------------------------------------------
    if (entityType === 'COURSE' && entityId) {
      const course = await prisma.course.findFirst({
        where: {
          program: { departmentId: targetDepartmentId },
          OR: [{ id: entityId }, { code: entityId }],
        },
        include: {
          program: { select: { name: true, code: true } },
          courseOutcomes: {
            include: {
              _count: { select: { coPoMappings: true, coPsoMappings: true } },
            },
            orderBy: { code: 'asc' },
          },
          offerings: {
            include: {
              faculty: { select: { id: true, fullName: true, email: true } },
              _count: { select: { enrollments: true, assessments: true } },
              attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
            orderBy: [{ academicYear: 'desc' }, { section: 'asc' }],
          },
        },
      });

      if (!course) {
        return NextResponse.json({ error: 'Course not found in your department' }, { status: 404 });
      }

      const runs = course.offerings
        .map((o) => o.attainmentRuns[0])
        .filter((r): r is NonNullable<typeof r> => Boolean(r));
      const latestScore =
        runs.length > 0
          ? Number((runs.reduce((s, r) => s + r.overallScore, 0) / runs.length).toFixed(2))
          : null;
      const attainmentPercent =
        latestScore !== null ? Number(((latestScore / 3.0) * 100).toFixed(1)) : null;

      return NextResponse.json({
        success: true,
        entityType: 'COURSE',
        course: {
          id: course.id,
          code: course.code,
          title: course.name,
          credits: course.credits,
          semester: course.semester,
          type: course.type,
          programName: course.program.name,
          mappedCoCount: course.courseOutcomes.length,
          latestScore,
          attainmentPercent,
          status:
            attainmentPercent === null
              ? 'PENDING'
              : attainmentPercent >= 80
                ? 'MET'
                : 'GAP',
        },
        courseOutcomes: course.courseOutcomes.map((co) => ({
          id: co.id,
          code: co.code,
          description: co.description,
          bloomLevel: co.bloomLevel,
          targetPercentage: co.targetPercentage,
          poMappingsCount: co._count.coPoMappings,
          psoMappingsCount: co._count.coPsoMappings,
        })),
        offerings: course.offerings.map((o) => {
          const r = o.attainmentRuns[0];
          const pct = r ? Number(((r.overallScore / 3.0) * 100).toFixed(1)) : null;
          return {
            offeringId: o.id,
            academicYear: o.academicYear,
            semester: o.semester,
            section: o.section,
            facultyName: o.faculty?.fullName || 'Unassigned',
            facultyEmail: o.faculty?.email || null,
            enrolledCount: o._count.enrollments,
            assessmentsCount: o._count.assessments,
            overallScore: r ? r.overallScore : null,
            attainmentPercent: pct,
            status: pct === null ? 'PENDING' : pct >= 80 ? 'MET' : 'GAP',
          };
        }),
      });
    }

    return NextResponse.json(
      { error: 'Provide search query (q) or entityType + id.' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Omnisearch error:', error);
    return NextResponse.json(
      { error: 'Internal server error processing intelligence query' },
      { status: 500 }
    );
  }
}
