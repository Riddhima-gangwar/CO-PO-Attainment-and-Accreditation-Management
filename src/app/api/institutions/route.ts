import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role === 'SUPER_ADMIN') {
      const institutions = await prisma.institution.findMany({
        include: {
          _count: {
            select: { departments: true, users: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({ institutions });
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

    return NextResponse.json({ institution });
  } catch (error) {
    console.error('Fetch institution error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve institution details' },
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

    if (!isAuthorizedRole(session.role, 'INSTITUTION_ADMIN')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const body = await req.json();
    const { id, name, legalName, address, contactEmail, contactPhone, website } = body;

    const targetId = session.role === 'SUPER_ADMIN' ? (id || session.institutionId) : session.institutionId;

    if (!targetId) {
      return NextResponse.json({ error: 'Institution ID is required' }, { status: 400 });
    }

    const updated = await prisma.institution.update({
      where: { id: targetId },
      data: {
        name,
        legalName,
        address,
        contactEmail,
        contactPhone,
        website,
      },
    });

    await logAuditEvent({
      userId: session.userId,
      institutionId: targetId,
      action: 'UPDATE_INSTITUTION_PROFILE',
      entityType: 'INSTITUTION',
      entityId: targetId,
      details: { name, contactEmail },
    });

    return NextResponse.json({ success: true, institution: updated });
  } catch (error) {
    console.error('Update institution error:', error);
    return NextResponse.json(
      { error: 'Failed to update institution details' },
      { status: 500 }
    );
  }
}
