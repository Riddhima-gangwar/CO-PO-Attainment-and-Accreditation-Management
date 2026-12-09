import { mutate, writeInstitution } from '@/lib/admin/governance';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!session.institutionId) {
      return NextResponse.json({ error: 'No institution associated with user' }, { status: 400 });
    }

    const institution = await prisma.institution.findUnique({
      where: { id: session.institutionId },
      include: {
        departments: {
          where: { status: 'ACTIVE' },
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: { departments: true, users: true },
        },
      },
    });

    if (!institution) {
      return NextResponse.json({ error: 'Institution not found' }, { status: 404 });
    }

    return NextResponse.json({ institution, ...(session.role === 'SUPER_ADMIN' ? { institutions: [institution] } : {}) });
  } catch (error) {
    console.error('Fetch institution error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve institution details' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  return mutate(req, writeInstitution);
}
