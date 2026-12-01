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

    const programOutcomes = await prisma.programOutcome.findMany({
      where: whereClause,
      include: {
        program: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { code: 'asc' },
    });

    // Sort numerically PO1 .. PO12
    programOutcomes.sort((a, b) => {
      const numA = parseInt(a.code.replace('PO', ''), 10) || 0;
      const numB = parseInt(b.code.replace('PO', ''), 10) || 0;
      return numA - numB;
    });

    return NextResponse.json({ programOutcomes });
  } catch (error) {
    console.error('Fetch POs error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve program outcomes' },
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
    const { id, targetScore, description } = body;

    if (!id) {
      return NextResponse.json({ error: 'PO ID required' }, { status: 400 });
    }

    const po = await prisma.programOutcome.update({
      where: { id },
      data: {
        ...(targetScore !== undefined && { targetScore: Number(targetScore) }),
        ...(description && { description: description.trim() }),
      },
    });

    return NextResponse.json({ programOutcome: po });
  } catch (error) {
    console.error('Update PO error:', error);
    return NextResponse.json(
      { error: 'Failed to update program outcome' },
      { status: 500 }
    );
  }
}
