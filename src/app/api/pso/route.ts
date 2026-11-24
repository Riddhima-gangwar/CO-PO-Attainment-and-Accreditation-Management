import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const programId = searchParams.get('programId');

    const whereClause: any = {};
    if (programId) {
      whereClause.programId = programId;
    } else if (session.institutionId && session.role !== 'SUPER_ADMIN') {
      whereClause.program = {
        department: {
          institutionId: session.institutionId,
        },
      };
    }

    const programSpecificOutcomes = await prisma.programSpecificOutcome.findMany({
      where: whereClause,
      include: {
        program: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { code: 'asc' },
    });

    return NextResponse.json({ programSpecificOutcomes });
  } catch (error) {
    console.error('Fetch PSOs error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve program specific outcomes' },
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

    if (!isAuthorizedRole(session.role, 'HOD')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const body = await req.json();
    const { programId, code, title, description, targetScore = 2.0 } = body;

    if (!programId || !code || !title || !description) {
      return NextResponse.json(
        { error: 'Program ID, PSO Code, Title, and Description are required' },
        { status: 400 }
      );
    }

    const pso = await prisma.programSpecificOutcome.create({
      data: {
        programId,
        code: code.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        targetScore: Number(targetScore) || 2.0,
      },
    });

    return NextResponse.json({ programSpecificOutcome: pso }, { status: 201 });
  } catch (error) {
    console.error('Create PSO error:', error);
    return NextResponse.json(
      { error: 'Failed to create program specific outcome' },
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
    const { id, title, description, targetScore } = body;

    if (!id) {
      return NextResponse.json({ error: 'PSO ID required' }, { status: 400 });
    }

    const pso = await prisma.programSpecificOutcome.update({
      where: { id },
      data: {
        ...(title && { title: title.trim() }),
        ...(description && { description: description.trim() }),
        ...(targetScore !== undefined && { targetScore: Number(targetScore) }),
      },
    });

    return NextResponse.json({ programSpecificOutcome: pso });
  } catch (error) {
    console.error('Update PSO error:', error);
    return NextResponse.json(
      { error: 'Failed to update program specific outcome' },
      { status: 500 }
    );
  }
}
