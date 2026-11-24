import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get('departmentId');
    const programId = searchParams.get('programId');
    const regulationId = searchParams.get('regulationId');
    const semester = searchParams.get('semester');
    const type = searchParams.get('type');
    const status = searchParams.get('status') || 'ACTIVE';
    const search = searchParams.get('search');

    const whereClause: any = {};

    // Status filter (Active by default, supports ARCHIVED or ALL)
    if (status !== 'ALL') {
      whereClause.status = status;
    }

    if (departmentId && departmentId !== 'ALL') {
      whereClause.program = {
        departmentId,
      };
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
      whereClause.semester = parseInt(semester, 10);
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ];
    }

    // Role-based scoping
    if (session.role === 'HOD' && session.departmentId && (!departmentId || departmentId === 'ALL')) {
      whereClause.program = {
        departmentId: session.departmentId,
      };
    } else if (session.role === 'FACULTY' && session.departmentId && (!departmentId || departmentId === 'ALL')) {
      whereClause.OR = [
        { program: { departmentId: session.departmentId } },
        { offerings: { some: { facultyId: session.userId } } },
      ];
    }

    const courses = await prisma.course.findMany({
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
        _count: {
          select: { courseOutcomes: true, offerings: true },
        },
      },
      orderBy: [{ semester: 'asc' }, { code: 'asc' }],
    });

    return NextResponse.json({ courses });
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
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json({ error: 'Forbidden: Only Head of Department (HOD) or Super Admin can create courses' }, { status: 403 });
    }

    const body = await req.json();
    const {
      programId,
      regulationId,
      code,
      name,
      semester,
      credits,
      lectureHours = 3,
      tutorialHours = 0,
      practicalHours = 0,
      type = 'THEORY',
      isElective = false,
      description,
    } = body;

    if (!programId || !code || !name || !semester || credits === undefined) {
      return NextResponse.json(
        { error: 'Program, Course Code, Course Name, Semester, and Credits are required' },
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

    // Verify program exists
    const program = await prisma.program.findUnique({
      where: { id: programId },
      include: { department: true },
    });

    if (!program) {
      return NextResponse.json({ error: 'Selected program does not exist' }, { status: 404 });
    }

    // HOD department scope check
    if (session.role === 'HOD' && session.departmentId !== program.departmentId) {
      return NextResponse.json({ error: 'Forbidden: You can only add courses to your assigned department' }, { status: 403 });
    }

    const formattedCode = code.trim().toUpperCase();

    // Check duplicate
    const existing = await prisma.course.findUnique({
      where: {
        programId_code: {
          programId,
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
        programId,
        regulationId: regulationId || null,
        code: formattedCode,
        name: name.trim(),
        semester: numSem,
        credits: numCredits,
        lectureHours: Number(lectureHours) || 0,
        tutorialHours: Number(tutorialHours) || 0,
        practicalHours: Number(practicalHours) || 0,
        type,
        isElective: Boolean(isElective),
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
      userId: session.userId,
      action: 'CREATE_COURSE',
      entityType: 'COURSE',
      entityId: course.id,
      details: { code: course.code, name: course.name, programId, credits: numCredits },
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
