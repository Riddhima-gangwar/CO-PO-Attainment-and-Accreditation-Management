import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { runId } = body;

    if (!runId) {
      return NextResponse.json({ error: 'Run ID is required' }, { status: 400 });
    }

    const run = await prisma.programAttainmentRun.findUnique({
      where: { id: runId },
      include: {
        program: {
          include: { department: { include: { institution: true } } },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: 'Program attainment run not found' }, { status: 404 });
    }

    // Recompute SHA-256 checksum on resultsPayload
    const calculatedSha256 = crypto
      .createHash('sha256')
      .update(run.resultsPayload)
      .digest('hex');

    const isValid = calculatedSha256 === run.checksumSha256;

    return NextResponse.json({
      success: true,
      verified: isValid,
      status: isValid ? 'VALID' : 'TAMPERED',
      isTampered: !isValid,
      storedChecksum: run.checksumSha256,
      calculatedChecksum: calculatedSha256,
      algorithm: 'SHA-256',
      programCode: run.program.code,
      programName: run.program.name,
      academicYear: run.academicYear,
      batch: run.batch,
      overallPoScore: run.overallPoScore,
      approvedBy: run.approvedBy,
      frozenAt: run.createdAt,
      auditedAt: new Date().toISOString(),
      verifiedBy: session.fullName,
      verifiedByRole: session.role,
    });
  } catch (error) {
    console.error('Verify program attainment run error:', error);
    return NextResponse.json(
      { error: 'Failed to verify cryptographic checksum of program attainment snapshot' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const runId = searchParams.get('runId');

    if (!runId) {
      return NextResponse.json({ error: 'Run ID is required' }, { status: 400 });
    }

    const run = await prisma.programAttainmentRun.findUnique({
      where: { id: runId },
      include: {
        program: {
          include: { department: { include: { institution: true } } },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: 'Program attainment run not found' }, { status: 404 });
    }

    const calculatedSha256 = crypto
      .createHash('sha256')
      .update(run.resultsPayload)
      .digest('hex');

    const isValid = calculatedSha256 === run.checksumSha256;

    return NextResponse.json({
      success: true,
      verified: isValid,
      status: isValid ? 'VALID' : 'TAMPERED',
      isTampered: !isValid,
      storedChecksum: run.checksumSha256,
      calculatedChecksum: calculatedSha256,
      algorithm: 'SHA-256',
      programCode: run.program.code,
      programName: run.program.name,
      academicYear: run.academicYear,
      batch: run.batch,
      overallPoScore: run.overallPoScore,
      approvedBy: run.approvedBy,
      frozenAt: run.createdAt,
      auditedAt: new Date().toISOString(),
      verifiedBy: session.fullName,
      verifiedByRole: session.role,
    });
  } catch (error) {
    console.error('Verify program attainment run error:', error);
    return NextResponse.json(
      { error: 'Failed to verify cryptographic checksum of program attainment snapshot' },
      { status: 500 }
    );
  }
}
