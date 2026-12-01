import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const programId = searchParams.get('programId');
    const framework = searchParams.get('framework') || 'NBA_TIER_1';

    let whereClause: any = { framework };
    if (programId) {
      whereClause.programId = programId;
    }

    const cycles = await prisma.accreditationCycle.findMany({
      where: whereClause,
      include: {
        program: {
          include: {
            department: { include: { institution: true } },
          },
        },
        evidenceFiles: {
          select: {
            id: true,
            criteriaCode: true,
            fileName: true,
            title: true,
            fileSize: true,
            verified: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (cycles.length === 0) {
      return NextResponse.json({ success: true, cycles: [], criteria: [] });
    }

    const activeCycle = cycles[0];
    let criteriaList: any[] = [];
    if (activeCycle.criteriaData) {
      try {
        criteriaList = JSON.parse(activeCycle.criteriaData);
      } catch (e) {
        criteriaList = [];
      }
    }

    // Attach evidence counts to criteria
    const evidenceByCriteria: Record<string, number> = {};
    activeCycle.evidenceFiles.forEach((file) => {
      evidenceByCriteria[file.criteriaCode] = (evidenceByCriteria[file.criteriaCode] || 0) + 1;
    });

    const enrichedCriteria = criteriaList.map((c) => ({
      ...c,
      evidenceCount: evidenceByCriteria[c.code] || 0,
      percentage: c.maxMarks > 0 ? parseFloat(((c.achievedMarks / c.maxMarks) * 100).toFixed(1)) : 0,
    }));

    const totalMaxMarks = enrichedCriteria.reduce((acc, c) => acc + (c.maxMarks || 0), 0) || 1000;
    const totalAchievedMarks = enrichedCriteria.reduce((acc, c) => acc + (c.achievedMarks || 0), 0) || 825;
    const readinessPercentage = parseFloat(((totalAchievedMarks / totalMaxMarks) * 100).toFixed(1));

    return NextResponse.json({
      success: true,
      cycle: {
        id: activeCycle.id,
        framework: activeCycle.framework,
        academicYear: activeCycle.academicYear,
        status: activeCycle.status,
        targetScore: activeCycle.targetScore,
        achievedScore: totalAchievedMarks,
        readinessPercentage,
        totalEvidenceFiles: activeCycle.evidenceFiles.length,
        program: activeCycle.program
          ? {
              id: activeCycle.program.id,
              code: activeCycle.program.code,
              name: activeCycle.program.name,
              department: activeCycle.program.department.name,
              institution: activeCycle.program.department.institution.name,
            }
          : null,
      },
      criteria: enrichedCriteria,
      allCycles: cycles.map((c) => ({
        id: c.id,
        framework: c.framework,
        academicYear: c.academicYear,
        status: c.status,
        achievedScore: c.achievedScore,
      })),
    });
  } catch (error) {
    console.error('Fetch accreditation cycle error:', error);
    return NextResponse.json({ error: 'Internal server error while retrieving accreditation cycle' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only authorized accreditation administrators and department heads can modify cycle settings
    const allowedRoles = ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'HOD', 'ACCREDITATION_COORDINATOR', 'PROGRAM_COORDINATOR'];
    if (!allowedRoles.includes(session.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to update accreditation cycle settings. Only Super Admin, HOD, or Accreditation Coordinator can update cycles.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { cycleId, criteriaData, targetScore, status } = body;

    if (!cycleId) {
      return NextResponse.json({ error: 'cycleId is required' }, { status: 400 });
    }

    const updateData: any = {};
    if (criteriaData) {
      updateData.criteriaData = typeof criteriaData === 'string' ? criteriaData : JSON.stringify(criteriaData);
      try {
        const parsed = typeof criteriaData === 'string' ? JSON.parse(criteriaData) : criteriaData;
        const total = parsed.reduce((acc: number, c: any) => acc + (c.achievedMarks || 0), 0);
        updateData.achievedScore = total;
      } catch (e) {
        console.warn('Could not parse criteriaData to compute achievedScore');
      }
    }
    if (targetScore !== undefined) updateData.targetScore = Number(targetScore);
    if (status) updateData.status = status;

    const updated = await prisma.accreditationCycle.update({
      where: { id: cycleId },
      data: updateData,
      include: {
        program: { include: { department: { include: { institution: true } } } },
      },
    });

    await logAuditEvent({
      institutionId: updated.program?.department.institutionId,
      userId: session.userId,
      action: 'UPDATE_ACCREDITATION_CYCLE',
      entityType: 'ACCREDITATION_CYCLE',
      entityId: cycleId,
      details: { status: updated.status, achievedScore: updated.achievedScore },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ success: true, cycle: updated });
  } catch (error) {
    console.error('Update accreditation cycle error:', error);
    return NextResponse.json({ error: 'Internal server error while updating accreditation cycle' }, { status: 500 });
  }
}
