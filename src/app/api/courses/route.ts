import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession, getCurrentUser } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    const { searchParams } = new URL(req.url);
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;
    const programId = searchParams.get('programId');
    const regulationId = searchParams.get('regulationId');
    const semester = searchParams.get('semester');
    const type = searchParams.get('type');
    const status = searchParams.get('status') || 'ACTIVE';
    const search = searchParams.get('search')?.trim();

    // RBAC: HOD/FACULTY strictly scoped to user.departmentId; only ADMIN may pass ?departmentId=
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

    const whereClause: any = {};

    if (status !== 'ALL') {
      whereClause.status = status;
    }

    if (targetDepartmentId) {
      whereClause.program = { departmentId: targetDepartmentId };
    }

    if (programId && programId !== 'ALL') {
      whereClause.programId = programId;
    }

    if (regulationId && regulationId !== 'ALL') {
      whereClause.regulationId = regulationId;
    }

    if (type && type !== 'ALL') {
      whereClause.type = type;
    }

    if (semester && semester !== 'ALL') {
      const parsedSem = parseInt(semester, 10);
      if (!isNaN(parsedSem)) {
        whereClause.semester = parsedSem;
      }
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ];
    }

    const rawCourses = await prisma.course.findMany({
      where: whereClause,
      include: {
        program: {
          select: {
            id: true,
            name: true,
            code: true,
            departmentId: true,
            department: {
              select: { id: true, name: true, code: true },
            },
          },
        },
        regulation: {
          select: { id: true, name: true, code: true },
        },
        courseOutcomes: {
          select: {
            id: true,
            _count: {
              select: {
                coPoMappings: {
                  where: { correlationLevel: { gt: 0 } },
                },
              },
            },
          },
        },
        offerings: {
          where: { status: { in: ['ACTIVE', 'MARKS_LOCKED', 'COMPLETED'] } },
          select: {
            id: true,
            section: true,
            academicYear: true,
            faculty: {
              select: { id: true, fullName: true },
            },
            _count: {
              select: { enrollments: true },
            },
          },
          orderBy: { section: 'asc' },
        },
        _count: {
          select: { courseOutcomes: true, offerings: true },
        },
      },
      orderBy: [{ semester: 'asc' }, { code: 'asc' }],
    });

    const courses = rawCourses.map((c) => {
      const coCount = c._count.courseOutcomes;
      const mappedCoCount = c.courseOutcomes.filter(
        (co) => co._count.coPoMappings > 0
      ).length;
      const offerings = c.offerings.map((o) => ({
        id: o.id,
        section: o.section,
        academicYear: o.academicYear,
        faculty: o.faculty ? { id: o.faculty.id, fullName: o.faculty.fullName } : null,
        enrolledCount: o._count.enrollments,
      }));
      const hasAssignedFaculty = offerings.some((o) => o.faculty !== null);

      const readinessStatus: 'READY' | 'PARTIAL' | 'SETUP_NEEDED' =
        coCount === 0
          ? 'SETUP_NEEDED'
          : mappedCoCount > 0 && hasAssignedFaculty
            ? 'READY'
            : 'PARTIAL';

      const courseType =
        c.type === 'PRACTICAL'
          ? 'Lab'
          : c.isElective
            ? 'Elective'
            : 'Core';

      return {
        id: c.id,
        programId: c.programId,
        regulationId: c.regulationId,
        code: c.code,
        title: c.name,
        name: c.name,
        credits: c.credits,
        semester: c.semester,
        courseType,
        type: c.type,
        isElective: c.isElective,
        lectureHours: c.lectureHours,
        tutorialHours: c.tutorialHours,
        practicalHours: c.practicalHours,
        description: c.description,
        status: c.status,
        program: c.program,
        regulation: c.regulation,
        coCount,
        mappedCoCount,
        offerings,
        readinessStatus,
        _count: c._count,
      };
    });

    const summary = {
      totalCourses: courses.length,
      totalCredits: Number(
        courses.reduce((sum, c) => sum + (c.credits || 0), 0).toFixed(1)
      ),
      accreditationReadyCount: courses.filter(
        (c) => c.readinessStatus === 'READY'
      ).length,
      missingCosCount: courses.filter(
        (c) => c.readinessStatus === 'SETUP_NEEDED'
      ).length,
    };

    return NextResponse.json({
      success: true,
      departmentId: targetDepartmentId,
      summary,
      courses,
    });
  } catch (error) {
    console.error('Fetch courses error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve course catalog' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = ADMIN_ROLES.has(user.role);
    if (!isAdmin && user.role !== 'HOD') {
      return NextResponse.json(
        { error: 'Forbidden: Only Head of Department (HOD) or Admin can create courses' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      programId,
      departmentId,
      regulationId,
      code,
      name,
      title,
      semester,
      credits,
      lectureHours = 3,
      tutorialHours = 0,
      practicalHours = 0,
      type,
      courseType,
      isElective,
      description,
    } = body;

    const resolvedName = (title || name || '').trim();
    if (!code || !resolvedName || !semester || credits === undefined) {
      return NextResponse.json(
        { error: 'Course Code, Title, Semester, and Credits are required' },
        { status: 400 }
      );
    }

    const numCredits = Number(credits);
    if (isNaN(numCredits) || numCredits <= 0) {
      return NextResponse.json({ error: 'Credits must be a positive number' }, { status: 400 });
    }

    const numSem = Number(semester);
    if (isNaN(numSem) || numSem < 1 || numSem > 8) {
      return NextResponse.json({ error: 'Semester must be between 1 and 8' }, { status: 400 });
    }

    // Resolve target Program (either explicit programId or department's primary program)
    let program = null;
    if (programId) {
      program = await prisma.program.findUnique({
        where: { id: programId },
        include: { department: true },
      });
    } else {
      const targetDeptId =
        isAdmin && departmentId ? departmentId : user.departmentId;
      if (targetDeptId) {
        program = await prisma.program.findFirst({
          where: { departmentId: targetDeptId, status: 'ACTIVE' },
          include: { department: true },
          orderBy: { createdAt: 'asc' },
        });
      }
    }

    if (!program) {
      return NextResponse.json({ error: 'Target department program does not exist' }, { status: 404 });
    }

    // HOD department scope check
    if (!isAdmin && user.departmentId !== program.departmentId) {
      return NextResponse.json(
        { error: 'Forbidden: You can only add courses to your assigned department' },
        { status: 403 }
      );
    }

    const resolvedType =
      type ||
      (courseType === 'Lab'
        ? 'PRACTICAL'
        : 'THEORY');
    const resolvedElective =
      typeof isElective === 'boolean' ? isElective : courseType === 'Elective';

    const formattedCode = code.trim().toUpperCase();

    // Check duplicate
    const existing = await prisma.course.findUnique({
      where: {
        programId_code: {
          programId: program.id,
          code: formattedCode,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Course code "${formattedCode}" already exists in this program` },
        { status: 409 }
      );
    }

    const course = await prisma.course.create({
      data: {
        programId: program.id,
        regulationId: regulationId || null,
        code: formattedCode,
        name: resolvedName,
        semester: numSem,
        credits: numCredits,
        lectureHours: Number(lectureHours) || 0,
        tutorialHours: Number(tutorialHours) || 0,
        practicalHours: Number(practicalHours) || 0,
        type: resolvedType,
        isElective: resolvedElective,
        description: description?.trim() || null,
        status: 'ACTIVE',
      },
      include: {
        program: { include: { department: true } },
        regulation: true,
      },
    });

    await logAuditEvent({
      institutionId: program.department.institutionId,
      userId: user.id,
      action: 'CREATE_COURSE',
      entityType: 'COURSE',
      entityId: course.id,
      details: { code: course.code, name: course.name, programId: program.id, credits: numCredits },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error('Create course error:', error);
    return NextResponse.json(
      { error: 'Failed to create course' },
      { status: 500 }
    );
  }
}
