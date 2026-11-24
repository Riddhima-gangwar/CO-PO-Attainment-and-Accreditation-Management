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
      return NextResponse.json({ error: 'Attainment Run ID is required' }, { status: 400 });
    }

    const run = await prisma.attainmentRun.findUnique({
      where: { id: runId },
      include: {
        courseOffering: {
          include: {
            course: { select: { code: true, name: true } },
          },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: 'Attainment Run snapshot not found' }, { status: 404 });
    }

    // Recompute SHA-256 hash over resultsPayload
    const computedHash = crypto
      .createHash('sha256')
      .update(run.resultsPayload)
      .digest('hex');

    const storedHash = run.checksumSha256 || '';
    const isTamperFree = Boolean(storedHash && computedHash.toLowerCase() === storedHash.toLowerCase());

    return NextResponse.json({
      isValid: true,
      isTamperFree,
      computedHash,
      storedHash,
      match: isTamperFree,
      verifiedAt: new Date().toISOString(),
      run: {
        id: run.id,
        courseCode: run.courseOffering.course.code,
        courseName: run.courseOffering.course.name,
        academicYear: run.academicYear,
        status: run.status,
        overallScore: run.overallScore,
        approvedBy: run.approvedBy,
        createdAt: run.createdAt,
      },
    });
  } catch (error) {
    console.error('Verify attainment snapshot error:', error);
    return NextResponse.json(
      { error: 'Failed to verify cryptographic audit checksum' },
      { status: 500 }
    );
  }
}
