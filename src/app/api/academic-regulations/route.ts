import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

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
    }

    const regulations = await prisma.academicRegulation.findMany({
      where: whereClause,
      include: {
        program: {
          select: { id: true, name: true, code: true, departmentId: true },
        },
        _count: {
          select: { courses: true },
        },
      },
      orderBy: { effectiveStartYear: 'desc' },
    });

    return NextResponse.json({ regulations });
  } catch (error) {
    console.error('Fetch regulations error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve academic regulations' },
      { status: 500 }
    );
  }
}
