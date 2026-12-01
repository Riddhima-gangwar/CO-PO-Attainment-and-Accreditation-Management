import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

async function getScopedCourse(
  courseId: string,
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      program: { select: { departmentId: true } },
    },
  });

  if (!course) {
    return { error: NextResponse.json({ error: 'Course not found' }, { status: 404 }) };
  }

  const isAdmin = ADMIN_ROLES.has(user.role);
  if (!isAdmin && user.departmentId !== course.program.departmentId) {
    return {
      error: NextResponse.json(
        { error: 'Forbidden: Course belongs to another department' },
        { status: 403 }
      ),
    };
  }

  return { course };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const check = await getScopedCourse(id, user);
    if (check.error) return check.error;

    const outcomes = await prisma.courseOutcome.findMany({
      where: { courseId: id },
      orderBy: { code: 'asc' },
      include: {
        _count: {
          select: {
            coPoMappings: { where: { correlationLevel: { gt: 0 } } },
            assessmentQuestions: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      courseId: id,
      outcomes,
    });
  } catch (error) {
    console.error('GET course outcomes error:', error);
    return NextResponse.json(
      { error: 'Failed to load course outcomes' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin && user.role !== 'HOD' && user.role !== 'FACULTY') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await context.params;
    const check = await getScopedCourse(id, user);
    if (check.error) return check.error;
    const course = check.course!;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // 1-Click Bulk NBA CO1-CO5 Template Generator
    if (body.autoGenerate === true) {
      const existing = await prisma.courseOutcome.findMany({
        where: { courseId: id },
        select: { code: true },
      });
      const existingCodes = new Set(existing.map((e) => e.code.toUpperCase()));

      const template = [
        {
          code: 'CO1',
          bloomLevel: 'L2_UNDERSTAND',
          description: `Explain foundational concepts, terminology, and core principles of ${course.name}.`,
        },
        {
          code: 'CO2',
          bloomLevel: 'L3_APPLY',
          description: `Apply standard methods, models, and problem-solving techniques in ${course.name} to structured engineering tasks.`,
        },
        {
          code: 'CO3',
          bloomLevel: 'L4_ANALYZE',
          description: `Analyze system behavior, trade-offs, and performance bottlenecks within ${course.name}.`,
        },
        {
          code: 'CO4',
          bloomLevel: 'L5_EVALUATE',
          description: `Evaluate alternative architectures, algorithms, or experimental results for ${course.name} against engineering benchmarks.`,
        },
        {
          code: 'CO5',
          bloomLevel: 'L6_CREATE',
          description: `Design and implement a complete, verifiable solution using ${course.name} principles.`,
        },
      ];

      const toCreate = template.filter((t) => !existingCodes.has(t.code));
      if (toCreate.length === 0) {
        const all = await prisma.courseOutcome.findMany({
          where: { courseId: id },
          orderBy: { code: 'asc' },
        });
        return NextResponse.json({ success: true, createdCount: 0, outcomes: all });
      }

      await prisma.$transaction(
        toCreate.map((item) =>
          prisma.courseOutcome.create({
            data: {
              courseId: id,
              code: item.code,
              bloomLevel: item.bloomLevel,
              description: item.description,
              targetPercentage: 60.0,
              status: 'ACTIVE',
            },
          })
        )
      );

      const outcomes = await prisma.courseOutcome.findMany({
        where: { courseId: id },
        orderBy: { code: 'asc' },
      });

      return NextResponse.json(
        { success: true, createdCount: toCreate.length, outcomes },
        { status: 201 }
      );
    }

    // Single CO Creation
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const description =
      typeof body.description === 'string' ? body.description.trim() : '';
    const bloomLevel =
      typeof body.bloomLevel === 'string' && body.bloomLevel.trim()
        ? body.bloomLevel.trim()
        : 'L3_APPLY';

    if (!code || !description) {
      return NextResponse.json(
        { error: 'CO code and description are required' },
        { status: 400 }
      );
    }

    const dup = await prisma.courseOutcome.findUnique({
      where: { courseId_code: { courseId: id, code } },
    });
    if (dup) {
      return NextResponse.json(
        { error: `${code} already exists for this course` },
        { status: 409 }
      );
    }

    const created = await prisma.courseOutcome.create({
      data: {
        courseId: id,
        code,
        description,
        bloomLevel,
        targetPercentage: 60.0,
        status: 'ACTIVE',
      },
    });

    return NextResponse.json({ success: true, outcome: created }, { status: 201 });
  } catch (error) {
    console.error('POST course outcome error:', error);
    return NextResponse.json(
      { error: 'Failed to create course outcome' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin && user.role !== 'HOD') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await context.params;
    const check = await getScopedCourse(id, user);
    if (check.error) return check.error;

    const { searchParams } = new URL(req.url);
    const outcomeId = searchParams.get('outcomeId')?.trim();
    if (!outcomeId) {
      return NextResponse.json({ error: 'outcomeId is required' }, { status: 400 });
    }

    const outcome = await prisma.courseOutcome.findFirst({
      where: { id: outcomeId, courseId: id },
      include: {
        assessmentQuestions: {
          select: { _count: { select: { studentMarks: true } } },
        },
      },
    });

    if (!outcome) {
      return NextResponse.json({ error: 'Course outcome not found' }, { status: 404 });
    }

    const hasMarks = outcome.assessmentQuestions.some(
      (q) => q._count.studentMarks > 0
    );
    if (hasMarks) {
      return NextResponse.json(
        { error: 'Cannot delete CO because student marks are already recorded against it.' },
        { status: 409 }
      );
    }

    await prisma.courseOutcome.delete({ where: { id: outcomeId } });
    return NextResponse.json({ success: true, deletedId: outcomeId });
  } catch (error) {
    console.error('DELETE course outcome error:', error);
    return NextResponse.json(
      { error: 'Failed to delete course outcome' },
      { status: 500 }
    );
  }
}
