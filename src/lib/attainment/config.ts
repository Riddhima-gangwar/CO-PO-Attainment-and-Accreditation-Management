import prisma from '@/lib/prisma';

export interface AttainmentConfiguration {
  cieWeight: number; // e.g. 0.40 (40% Continuous Internal Evaluation)
  seeWeight: number; // e.g. 0.60 (60% Semester End Examination)
  directWeight: number; // e.g. 0.80 (80% Direct Assessment)
  indirectWeight: number; // e.g. 0.20 (20% Indirect Exit Surveys)
  targetThresholdRatio: number; // e.g. 0.60 (60% Target Benchmark)
  levelRules: {
    l3: number; // e.g. 70% of students
    l2: number; // e.g. 60% of students
    l1: number; // e.g. 50% of students
  };
  source: 'REQUEST_OVERRIDE' | 'DATABASE_SAVED_CONFIG' | 'DATABASE_LOCKED_RUN' | 'SYSTEM_DEFAULT';
  updatedAt?: string;
  updatedBy?: string;
}

export const DEFAULT_ATTAINMENT_CONFIG: AttainmentConfiguration = {
  cieWeight: 0.40,
  seeWeight: 0.60,
  directWeight: 0.80,
  indirectWeight: 0.20,
  targetThresholdRatio: 0.60,
  levelRules: {
    l3: 70,
    l2: 60,
    l1: 50,
  },
  source: 'SYSTEM_DEFAULT',
};

/**
 * Retrieves the active institutional/program attainment configuration from database.
 * Priority:
 * 1. Explicit query/body parameters (if passed)
 * 2. Database saved config in AuditLog (action: 'INSTITUTIONAL_ATTAINMENT_CONFIG')
 * 3. Latest locked ProgramAttainmentRun or AttainmentRun weights
 * 4. Default NBA Tier-I baseline
 */
export async function getInstitutionalAttainmentConfig(options?: {
  offeringId?: string;
  programId?: string;
  explicitCieWeight?: number;
  explicitSeeWeight?: number;
  explicitDirectWeight?: number;
  explicitIndirectWeight?: number;
  explicitThreshold?: number;
}): Promise<AttainmentConfiguration> {
  // If explicitly passed, override with requested weights
  if (
    options?.explicitDirectWeight !== undefined ||
    options?.explicitIndirectWeight !== undefined ||
    options?.explicitCieWeight !== undefined ||
    options?.explicitSeeWeight !== undefined ||
    options?.explicitThreshold !== undefined
  ) {
    return {
      cieWeight: options.explicitCieWeight ?? DEFAULT_ATTAINMENT_CONFIG.cieWeight,
      seeWeight: options.explicitSeeWeight ?? DEFAULT_ATTAINMENT_CONFIG.seeWeight,
      directWeight: options.explicitDirectWeight ?? DEFAULT_ATTAINMENT_CONFIG.directWeight,
      indirectWeight: options.explicitIndirectWeight ?? DEFAULT_ATTAINMENT_CONFIG.indirectWeight,
      targetThresholdRatio: options.explicitThreshold ?? DEFAULT_ATTAINMENT_CONFIG.targetThresholdRatio,
      levelRules: DEFAULT_ATTAINMENT_CONFIG.levelRules,
      source: 'REQUEST_OVERRIDE',
    };
  }

  try {
    // Check database for saved institutional attainment config
    const savedConfigLog = await prisma.auditLog.findFirst({
      where: { action: 'INSTITUTIONAL_ATTAINMENT_CONFIG' },
      orderBy: { createdAt: 'desc' },
    });

    if (savedConfigLog?.details) {
      const parsed =
        typeof savedConfigLog.details === 'string'
          ? JSON.parse(savedConfigLog.details)
          : savedConfigLog.details;
      return {
        cieWeight: typeof parsed.cieWeight === 'number' ? parsed.cieWeight : DEFAULT_ATTAINMENT_CONFIG.cieWeight,
        seeWeight: typeof parsed.seeWeight === 'number' ? parsed.seeWeight : DEFAULT_ATTAINMENT_CONFIG.seeWeight,
        directWeight: typeof parsed.directWeight === 'number' ? parsed.directWeight : DEFAULT_ATTAINMENT_CONFIG.directWeight,
        indirectWeight: typeof parsed.indirectWeight === 'number' ? parsed.indirectWeight : DEFAULT_ATTAINMENT_CONFIG.indirectWeight,
        targetThresholdRatio: typeof parsed.targetThresholdRatio === 'number' ? parsed.targetThresholdRatio : DEFAULT_ATTAINMENT_CONFIG.targetThresholdRatio,
        levelRules: parsed.levelRules || DEFAULT_ATTAINMENT_CONFIG.levelRules,
        source: 'DATABASE_SAVED_CONFIG',
        updatedAt: savedConfigLog.createdAt.toISOString(),
      };
    }

    // Check latest ProgramAttainmentRun if programId provided
    if (options?.programId) {
      const run = await prisma.programAttainmentRun.findFirst({
        where: { programId: options.programId },
        orderBy: { createdAt: 'desc' },
      });
      if (run) {
        return {
          cieWeight: DEFAULT_ATTAINMENT_CONFIG.cieWeight,
          seeWeight: DEFAULT_ATTAINMENT_CONFIG.seeWeight,
          directWeight: run.directWeightage,
          indirectWeight: run.indirectWeightage,
          targetThresholdRatio: DEFAULT_ATTAINMENT_CONFIG.targetThresholdRatio,
          levelRules: DEFAULT_ATTAINMENT_CONFIG.levelRules,
          source: 'DATABASE_LOCKED_RUN',
        };
      }
    }
  } catch (err) {
    console.warn('Could not read saved attainment config from database, using baseline:', err);
  }

  return DEFAULT_ATTAINMENT_CONFIG;
}

/**
 * Saves/updates the institutional attainment configuration in the database
 */
export async function saveInstitutionalAttainmentConfig(
  config: Partial<AttainmentConfiguration>,
  userId?: string,
  institutionId?: string
): Promise<AttainmentConfiguration> {
  const merged: AttainmentConfiguration = {
    cieWeight: config.cieWeight ?? DEFAULT_ATTAINMENT_CONFIG.cieWeight,
    seeWeight: config.seeWeight ?? DEFAULT_ATTAINMENT_CONFIG.seeWeight,
    directWeight: config.directWeight ?? DEFAULT_ATTAINMENT_CONFIG.directWeight,
    indirectWeight: config.indirectWeight ?? DEFAULT_ATTAINMENT_CONFIG.indirectWeight,
    targetThresholdRatio: config.targetThresholdRatio ?? DEFAULT_ATTAINMENT_CONFIG.targetThresholdRatio,
    levelRules: config.levelRules ?? DEFAULT_ATTAINMENT_CONFIG.levelRules,
    source: 'DATABASE_SAVED_CONFIG',
  };

  const inst = institutionId
    ? { id: institutionId }
    : await prisma.institution.findFirst({ select: { id: true } });

  await prisma.auditLog.create({
    data: {
      action: 'INSTITUTIONAL_ATTAINMENT_CONFIG',
      entityType: 'ACADEMIC_REGULATION',
      institutionId: inst?.id || null,
      userId: userId || null,
      details: JSON.stringify(merged),
    },
  });

  return merged;
}
