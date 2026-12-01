import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json(
        {
          error:
            'Forbidden: Only the Head of Department (HOD) or Super Admin can unfreeze an attainment run',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { runId, reason } = body;

    if (!runId) {
      return NextResponse.json({ error: 'Run ID is required' }, { status: 400 });
    }

    const run = await prisma.attainmentRun.findUnique({
      where: { id: runId },
      include: {
        courseOffering: {
          include: {
            course: { include: { program: { include: { department: true } } } },
          },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: 'Attainment run not found' }, { status: 404 });
    }

    // Verify department match if HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      run.courseOffering.course.program.department.id !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only unfreeze runs for courses in your department' },
        { status: 403 }
      );
    }

    // Update status to PREVIEW
    const updated = await prisma.attainmentRun.update({
      where: { id: runId },
      data: { status: 'PREVIEW' },
    });

    // Revert offering to ACTIVE
    await prisma.courseOffering.update({
      where: { id: run.courseOfferingId },
      data: { status: 'ACTIVE' },
    });

    await logAuditEvent({
      institutionId: run.courseOffering.course.program.department.institutionId,
      userId: session.userId,
      action: 'UNFREEZE_ATTAINMENT_SNAPSHOT',
      entityType: 'ATTAINMENT_RUN',
      entityId: runId,
      details: {
        courseCode: run.courseOffering.course.code,
        reason: reason || 'Unlocked by academic authority for marks adjustment',
        unlockedByRole: session.role,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: 'Attainment calculation unfreezed and marks ledger unlocked for revision.',
      run: updated,
    });
  } catch (error) {
    console.error('Unlock attainment run error:', error);
    return NextResponse.json(
      { error: 'Failed to unlock attainment run' },
      { status: 500 }
    );
  }
}
