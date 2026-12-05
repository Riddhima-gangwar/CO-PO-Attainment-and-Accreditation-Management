import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

function sortOutcomeCodes<T extends { code: string }>(items: T[], prefix: string): T[] {
  return [...items].sort((a, b) => {
    const numA = parseInt(a.code.replace(prefix, ''), 10) || 0;
    const numB = parseInt(b.code.replace(prefix, ''), 10) || 0;
    return numA - numB;
  });
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    const { searchParams } = new URL(req.url);
    const requestedCourseId = searchParams.get('courseId')?.trim() || null;
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;

    let targetDepartmentId: string | null = null;
    if (isAdmin) {
      if (requestedDepartmentId && requestedDepartmentId !== 'ALL') {
        targetDepartmentId = requestedDepartmentId;
      } else if (!requestedDepartmentId && user.departmentId) {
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

    const rawCourses = await prisma.course.findMany({
      where: {
        status: 'ACTIVE',
        ...(targetDepartmentId ? { program: { departmentId: targetDepartmentId } } : {}),
      },
      select: {
        id: true,
        code: true,
        name: true,
        semester: true,
        programId: true,
        _count: {
          select: { courseOutcomes: true },
        },
      },
      orderBy: [{ semester: 'asc' }, { code: 'asc' }],
    });

    const courses = rawCourses.map((c) => ({
      id: c.id,
      code: c.code,
      title: c.name,
      semester: c.semester,
      coCount: c._count.courseOutcomes,
    }));

    if (rawCourses.length === 0) {
      return NextResponse.json({
        courses: [],
        selectedCourseId: null,
        outcomes: [],
        programOutcomes: [],
        programSpecificOutcomes: [],
        mappings: [],
      });
    }

    let selectedCourse = requestedCourseId
      ? rawCourses.find((c) => c.id === requestedCourseId) || null
      : rawCourses.find((c) => c._count.courseOutcomes > 0) || rawCourses[0];

    if (requestedCourseId && !selectedCourse) {
      const existingCourse = await prisma.course.findUnique({
        where: { id: requestedCourseId },
        select: { id: true },
      });
      if (existingCourse) {
        return NextResponse.json(
          { error: 'Forbidden: Course is outside your department scope.' },
          { status: 403 }
        );
      }
      return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
    }

    if (!selectedCourse) {
      selectedCourse = rawCourses[0];
    }

    const [outcomes, rawPos, rawPsos] = await Promise.all([
      prisma.courseOutcome.findMany({
        where: { courseId: selectedCourse.id, status: { not: 'ARCHIVED' } },
        select: {
          id: true,
          code: true,
          description: true,
          bloomLevel: true,
        },
        orderBy: { code: 'asc' },
      }),
      prisma.programOutcome.findMany({
        where: { programId: selectedCourse.programId, status: 'ACTIVE' },
        select: {
          id: true,
          code: true,
          title: true,
        },
      }),
      prisma.programSpecificOutcome.findMany({
        where: { programId: selectedCourse.programId, status: 'ACTIVE' },
        select: {
          id: true,
          code: true,
          title: true,
        },
      }),
    ]);

    const programOutcomes = sortOutcomeCodes(rawPos, 'PO');
    const programSpecificOutcomes = sortOutcomeCodes(rawPsos, 'PSO');

    const coIds = outcomes.map((o) => o.id);
    const [coPoRows, coPsoRows] = coIds.length
      ? await Promise.all([
          prisma.coPoMapping.findMany({
            where: {
              courseOutcomeId: { in: coIds },
              correlationLevel: { gt: 0 },
            },
            select: {
              courseOutcomeId: true,
              programOutcomeId: true,
              correlationLevel: true,
            },
          }),
          prisma.coPsoMapping.findMany({
            where: {
              courseOutcomeId: { in: coIds },
              correlationLevel: { gt: 0 },
            },
            select: {
              courseOutcomeId: true,
              programSpecificOutcomeId: true,
              correlationLevel: true,
            },
          }),
        ])
      : [[], []];

    const mappings = [
      ...coPoRows.map((m) => ({
        courseOutcomeId: m.courseOutcomeId,
        targetId: m.programOutcomeId,
        targetType: 'PO' as const,
        correlationLevel: m.correlationLevel as 1 | 2 | 3,
      })),
      ...coPsoRows.map((m) => ({
        courseOutcomeId: m.courseOutcomeId,
        targetId: m.programSpecificOutcomeId,
        targetType: 'PSO' as const,
        correlationLevel: m.correlationLevel as 1 | 2 | 3,
      })),
    ];

    return NextResponse.json({
      courses,
      selectedCourseId: selectedCourse.id,
      outcomes,
      programOutcomes,
      programSpecificOutcomes,
      mappings,
    });
  } catch (error) {
    console.error('Error fetching CO-PO mapping matrix:', error);
    return NextResponse.json(
      { error: 'Failed to load CO-PO articulation matrix.' },
      { status: 500 }
    );
  }
}

interface IncomingMappingItem {
  courseOutcomeId: string;
  targetId: string;
  targetType: 'PO' | 'PSO';
  correlationLevel: 0 | 1 | 2 | 3;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role === 'AUDITOR' || user.role === 'ACCREDITATION_COORDINATOR') {
      return NextResponse.json(
        { error: 'Forbidden: Read-only role cannot modify articulation mappings.' },
        { status: 403 }
      );
    }

    if (user.role === 'HOD') {
      return NextResponse.json(
        { error: 'HOD role has read-only review access to CO-PO articulation matrix.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const courseId = typeof body?.courseId === 'string' ? body.courseId.trim() : '';
    const rawMappings: unknown[] = Array.isArray(body?.mappings) ? body.mappings : [];

    if (!courseId) {
      return NextResponse.json({ error: 'courseId is required.' }, { status: 400 });
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        program: {
          select: {
            id: true,
            departmentId: true,
            department: { select: { institutionId: true } },
          },
        },
        courseOutcomes: {
          where: { status: { not: 'ARCHIVED' } },
          select: { id: true },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin) {
      if (!user.departmentId || course.program.departmentId !== user.departmentId) {
        return NextResponse.json(
          { error: 'Forbidden: You can only update courses within your department.' },
          { status: 403 }
        );
      }
    }

    const [validPos, validPsos] = await Promise.all([
      prisma.programOutcome.findMany({
        where: { programId: course.programId, status: 'ACTIVE' },
        select: { id: true },
      }),
      prisma.programSpecificOutcome.findMany({
        where: { programId: course.programId, status: 'ACTIVE' },
        select: { id: true },
      }),
    ]);

    const validCoIds = new Set(course.courseOutcomes.map((co) => co.id));
    const validPoIds = new Set(validPos.map((po) => po.id));
    const validPsoIds = new Set(validPsos.map((pso) => pso.id));

    const validMappings: IncomingMappingItem[] = [];
    for (const item of rawMappings) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Record<string, unknown>;
      const courseOutcomeId = typeof candidate.courseOutcomeId === 'string' ? candidate.courseOutcomeId : '';
      const targetId = typeof candidate.targetId === 'string' ? candidate.targetId : '';
      const targetType = candidate.targetType === 'PO' || candidate.targetType === 'PSO' ? candidate.targetType : null;
      const level = Number(candidate.correlationLevel);

      if (!validCoIds.has(courseOutcomeId) || !targetType) continue;
      if (![0, 1, 2, 3].includes(level)) continue;
      if (targetType === 'PO' && !validPoIds.has(targetId)) continue;
      if (targetType === 'PSO' && !validPsoIds.has(targetId)) continue;

      validMappings.push({
        courseOutcomeId,
        targetId,
        targetType,
        correlationLevel: level as 0 | 1 | 2 | 3,
      });
    }

    await prisma.$transaction(async (tx) => {
      for (const m of validMappings) {
        if (m.targetType === 'PO') {
          if (m.correlationLevel === 0) {
            await tx.coPoMapping.deleteMany({
              where: {
                courseOutcomeId: m.courseOutcomeId,
                programOutcomeId: m.targetId,
              },
            });
          } else {
            await tx.coPoMapping.upsert({
              where: {
                courseOutcomeId_programOutcomeId: {
                  courseOutcomeId: m.courseOutcomeId,
                  programOutcomeId: m.targetId,
                },
              },
              update: { correlationLevel: m.correlationLevel },
              create: {
                courseOutcomeId: m.courseOutcomeId,
                programOutcomeId: m.targetId,
                correlationLevel: m.correlationLevel,
              },
            });
          }
        } else {
          if (m.correlationLevel === 0) {
            await tx.coPsoMapping.deleteMany({
              where: {
                courseOutcomeId: m.courseOutcomeId,
                programSpecificOutcomeId: m.targetId,
              },
            });
          } else {
            await tx.coPsoMapping.upsert({
              where: {
                courseOutcomeId_programSpecificOutcomeId: {
                  courseOutcomeId: m.courseOutcomeId,
                  programSpecificOutcomeId: m.targetId,
                },
              },
              update: { correlationLevel: m.correlationLevel },
              create: {
                courseOutcomeId: m.courseOutcomeId,
                programSpecificOutcomeId: m.targetId,
                correlationLevel: m.correlationLevel,
              },
            });
          }
        }
      }

      await tx.auditLog.create({
        data: {
          institutionId: course.program.department?.institutionId || null,
          userId: user.id,
          action: 'UPDATE_CO_PO_MATRIX',
          entityType: 'COURSE',
          entityId: course.id,
          details: JSON.stringify({
            courseCode: course.code,
            updatedCells: validMappings.length,
            activeCells: validMappings.filter((m) => m.correlationLevel > 0).length,
          }),
        },
      });
    });

    return NextResponse.json({
      success: true,
      courseId: course.id,
      updatedCount: validMappings.length,
    });
  } catch (error) {
    console.error('Error saving CO-PO mapping matrix:', error);
    return NextResponse.json(
      { error: 'Failed to save CO-PO articulation matrix.' },
      { status: 500 }
    );
  }
}
