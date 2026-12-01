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
    const deptId = check.course!.program.departmentId;

    const [offerings, facultyList] = await Promise.all([
      prisma.courseOffering.findMany({
        where: { courseId: id },
        include: {
          faculty: { select: { id: true, fullName: true, email: true } },
          _count: { select: { enrollments: true } },
        },
        orderBy: [{ academicYear: 'desc' }, { section: 'asc' }],
      }),
      prisma.user.findMany({
        where: {
          role: 'FACULTY',
          status: 'ACTIVE',
          departmentId: deptId,
        },
        select: { id: true, fullName: true, email: true },
        orderBy: { fullName: 'asc' },
      }),
    ]);

    return NextResponse.json({
      success: true,
      courseId: id,
      offerings,
      facultyList,
    });
  } catch (error) {
    console.error('GET course offerings error:', error);
    return NextResponse.json(
      { error: 'Failed to load course offerings' },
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
    if (!isAdmin && user.role !== 'HOD') {
      return NextResponse.json(
        { error: 'Forbidden: Only HOD or Admin can assign sections' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const check = await getScopedCourse(id, user);
    if (check.error) return check.error;
    const course = check.course!;

    const body = await req.json().catch(() => null);
    const section = typeof body?.section === 'string' ? body.section.trim().toUpperCase() : '';
    const academicYear =
      typeof body?.academicYear === 'string' && body.academicYear.trim()
        ? body.academicYear.trim()
        : '2024-2025';
    const facultyId =
      typeof body?.facultyId === 'string' && body.facultyId.trim()
        ? body.facultyId.trim()
        : null;

    if (!section) {
      return NextResponse.json({ error: 'Section is required' }, { status: 400 });
    }

    const existing = await prisma.courseOffering.findUnique({
      where: {
        courseId_academicYear_semester_section: {
          courseId: id,
          academicYear,
          semester: course.semester,
          section,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Section ${section} (${academicYear}) already exists for this course` },
        { status: 409 }
      );
    }

    const offering = await prisma.courseOffering.create({
      data: {
        courseId: id,
        academicYear,
        semester: course.semester,
        section,
        facultyId,
        status: 'ACTIVE',
      },
      include: {
        faculty: { select: { id: true, fullName: true, email: true } },
      },
    });

    return NextResponse.json({ success: true, offering }, { status: 201 });
  } catch (error) {
    console.error('POST course offering error:', error);
    return NextResponse.json(
      { error: 'Failed to assign faculty section' },
      { status: 500 }
    );
  }
}
