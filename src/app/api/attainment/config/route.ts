import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import {
  getInstitutionalAttainmentConfig,
  saveInstitutionalAttainmentConfig,
} from '@/lib/attainment/config';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const offeringId = searchParams.get('offeringId') || undefined;
    const programId = searchParams.get('programId') || undefined;

    const config = await getInstitutionalAttainmentConfig({ offeringId, programId });

    return NextResponse.json({
      success: true,
      config,
    });
  } catch (error) {
    console.error('Fetch attainment config error:', error);
    return NextResponse.json(
      { error: 'Internal server error while fetching attainment config' },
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

    // Only SUPER_ADMIN, INSTITUTION_ADMIN, and HOD can modify institutional attainment settings
    const authorized = ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'HOD', 'ACCREDITATION_COORDINATOR'];
    if (!authorized.includes(session.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to update institutional attainment settings' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      cieWeight,
      seeWeight,
      directWeight,
      indirectWeight,
      targetThresholdRatio,
      levelRules,
    } = body;

    // Validate weight totals if provided
    if (cieWeight !== undefined && seeWeight !== undefined) {
      const sum = Number((cieWeight + seeWeight).toFixed(2));
      if (Math.abs(sum - 1.0) > 0.01) {
        return NextResponse.json(
          { error: `CIE (${cieWeight}) and SEE (${seeWeight}) weights must sum to 1.0 (100%)` },
          { status: 400 }
        );
      }
    }

    if (directWeight !== undefined && indirectWeight !== undefined) {
      const sum = Number((directWeight + indirectWeight).toFixed(2));
      if (Math.abs(sum - 1.0) > 0.01) {
        return NextResponse.json(
          { error: `Direct (${directWeight}) and Indirect (${indirectWeight}) weights must sum to 1.0 (100%)` },
          { status: 400 }
        );
      }
    }

    const updatedConfig = await saveInstitutionalAttainmentConfig(
      {
        cieWeight,
        seeWeight,
        directWeight,
        indirectWeight,
        targetThresholdRatio,
        levelRules,
      },
      session.userId,
      session.institutionId || undefined
    );

    return NextResponse.json({
      success: true,
      message: 'Institutional attainment configuration updated successfully.',
      config: updatedConfig,
    });
  } catch (error) {
    console.error('Update attainment config error:', error);
    return NextResponse.json(
      { error: 'Internal server error while updating attainment config' },
      { status: 500 }
    );
  }
}
