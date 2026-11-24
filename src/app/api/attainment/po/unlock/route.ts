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

    // Only HOD or Super Admin can unfreeze an institutional PO attainment run
    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json(
        {
          error:
            'Forbidden: Only the Head of Department (HOD) or Super Admin can unlock an institutional PO attainment snapshot',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { runId, reason } = body;

    if (!runId) {
      return NextResponse.json({ error: 'Run ID is required' }, { status: 400 });
    }

    const run = await prisma.programAttainmentRun.findUnique({
      where: { id: runId },
      include: {
        program: {
          include: { department: true },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: 'Program attainment run not found' }, { status: 404 });
    }

    // Verify department match if HOD
    if (
      session.role === 'HOD' &&
      session.departmentId &&
      run.program.departmentId !== session.departmentId
    ) {
      return NextResponse.json(
        { error: 'Forbidden: You can only unlock runs for programs in your assigned department' },
        { status: 403 }
      );
    }

    // Update status to DRAFT
    const updated = await prisma.programAttainmentRun.update({
      where: { id: runId },
      data: { status: 'DRAFT' },
    });

    await logAuditEvent({
      institutionId: run.program.department.institutionId,
      userId: session.userId,
      action: 'UNFREEZE_PROGRAM_PO_SNAPSHOT',
      entityType: 'PROGRAM_ATTAINMENT_RUN',
      entityId: runId,
      details: {
        programCode: run.program.code,
        academicYear: run.academicYear,
        batch: run.batch,
        reason: reason || 'Unlocked by academic authority for curriculum/marks revision',
        unlockedByRole: session.role,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      message: 'Program PO attainment calculation unlocked for revision.',
      run: updated,
    });
  } catch (error) {
    console.error('Unlock program attainment run error:', error);
    return NextResponse.json(
      { error: 'Failed to unlock program attainment run' },
      { status: 500 }
    );
  }
}
