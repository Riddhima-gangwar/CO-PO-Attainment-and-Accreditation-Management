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
    const search = searchParams.get('search');

    const whereClause: any = {};

    if (departmentId) {
      whereClause.departmentId = departmentId;
    } else if (session.institutionId && session.role !== 'SUPER_ADMIN') {
      whereClause.department = {
        institutionId: session.institutionId,
      };
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ];
    }

    const programs = await prisma.program.findMany({
      where: whereClause,
      include: {
        department: {
          select: { id: true, name: true, code: true, institutionId: true },
        },
        _count: {
          select: {
            courses: true,
            regulations: true,
            programOutcomes: true,
            programSpecificOutcomes: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ programs });
  } catch (error) {
    console.error('Fetch programs error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve academic programs' },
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

    // Only HOD or higher can create programs
    if (!isAuthorizedRole(session.role, 'HOD')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const body = await req.json();
    const {
      departmentId,
      name,
      code,
      degree = 'UG',
      durationYears = 4,
      totalSemesters = 8,
      description,
    } = body;

    if (!departmentId || !name || !code) {
      return NextResponse.json(
        { error: 'Department, Program Name, and Program Code are required' },
        { status: 400 }
      );
    }

    // Check department existence
    const department = await prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      return NextResponse.json({ error: 'Selected department does not exist' }, { status: 404 });
    }

    // Check scope if HOD
    if (session.role === 'HOD' && session.departmentId && session.departmentId !== departmentId) {
      return NextResponse.json({ error: 'Forbidden: HOD can only create programs in own department' }, { status: 403 });
    }

    // Check duplicate code
    const existing = await prisma.program.findUnique({
      where: {
        departmentId_code: {
          departmentId,
          code: code.trim().toUpperCase(),
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Program code "${code.trim().toUpperCase()}" already exists in this department` },
        { status: 409 }
      );
    }

    const program = await prisma.program.create({
      data: {
        departmentId,
        name: name.trim(),
        code: code.trim().toUpperCase(),
        degree,
        durationYears: Number(durationYears) || 4,
        totalSemesters: Number(totalSemesters) || 8,
        description: description?.trim() || null,
        status: 'ACTIVE',
      },
      include: {
        department: true,
      },
    });

    // Automatically seed standard 12 NBA POs for this program!
    const nbaPOs = [
      { code: 'PO1', title: 'Engineering Knowledge', description: 'Apply mathematics, science, engineering fundamentals, and specialization to complex engineering problems.' },
      { code: 'PO2', title: 'Problem Analysis', description: 'Identify, formulate, review literature, and analyze complex engineering problems reaching substantiated conclusions.' },
      { code: 'PO3', title: 'Design/Development of Solutions', description: 'Design solutions for complex engineering problems and system components or processes that meet specified needs.' },
      { code: 'PO4', title: 'Conduct Investigations of Complex Problems', description: 'Use research-based knowledge and methods to provide valid conclusions.' },
      { code: 'PO5', title: 'Modern Tool Usage', description: 'Create, select, and apply appropriate techniques, resources, and modern engineering and IT tools.' },
      { code: 'PO6', title: 'The Engineer and Society', description: 'Apply reasoning informed by contextual knowledge to assess societal, health, safety, and cultural issues.' },
      { code: 'PO7', title: 'Environment and Sustainability', description: 'Understand the impact of engineering solutions in societal and environmental contexts.' },
      { code: 'PO8', title: 'Ethics', description: 'Apply ethical principles and commit to professional ethics and norms of engineering practice.' },
      { code: 'PO9', title: 'Individual and Team Work', description: 'Function effectively as an individual, and as a member or leader in diverse and multidisciplinary teams.' },
      { code: 'PO10', title: 'Communication', description: 'Communicate effectively on complex engineering activities with the engineering community and society.' },
      { code: 'PO11', title: 'Project Management and Finance', description: 'Demonstrate knowledge and understanding of management principles and apply these to projects.' },
      { code: 'PO12', title: 'Life-long Learning', description: 'Recognize the need for, and have preparation to engage in independent and life-long learning.' },
    ];

    for (const po of nbaPOs) {
      await prisma.programOutcome.create({
        data: {
          programId: program.id,
          code: po.code,
          title: po.title,
          description: po.description,
          targetScore: 2.0,
        },
      });
    }

    await logAuditEvent({
      institutionId: department.institutionId,
      userId: session.userId,
      action: 'CREATE_PROGRAM',
      entityType: 'PROGRAM',
      entityId: program.id,
      details: { name: program.name, code: program.code, departmentId },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ program }, { status: 201 });
  } catch (error) {
    console.error('Create program error:', error);
    return NextResponse.json(
      { error: 'Failed to create academic program' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isAuthorizedRole(session.role, 'HOD')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const body = await req.json();
    const { id, name, degree, durationYears, totalSemesters, description, status } = body;

    if (!id) {
      return NextResponse.json({ error: 'Program ID required' }, { status: 400 });
    }

    const program = await prisma.program.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(degree && { degree }),
        ...(durationYears && { durationYears: Number(durationYears) }),
        ...(totalSemesters && { totalSemesters: Number(totalSemesters) }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(status && { status }),
      },
      include: {
        department: true,
      },
    });

    await logAuditEvent({
      institutionId: program.department.institutionId,
      userId: session.userId,
      action: 'UPDATE_PROGRAM',
      entityType: 'PROGRAM',
      entityId: program.id,
      details: { id, updates: body },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ program });
  } catch (error) {
    console.error('Update program error:', error);
    return NextResponse.json(
      { error: 'Failed to update academic program' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isAuthorizedRole(session.role, 'INSTITUTION_ADMIN')) {
      return NextResponse.json({ error: 'Forbidden: Only Admins can delete programs' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Program ID required' }, { status: 400 });
    }

    const program = await prisma.program.delete({
      where: { id },
      include: { department: true },
    });

    await logAuditEvent({
      institutionId: program.department.institutionId,
      userId: session.userId,
      action: 'DELETE_PROGRAM',
      entityType: 'PROGRAM',
      entityId: program.id,
      details: { name: program.name, code: program.code },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ message: 'Program deleted successfully' });
  } catch (error) {
    console.error('Delete program error:', error);
    return NextResponse.json(
      { error: 'Failed to delete academic program' },
      { status: 500 }
    );
  }
}
