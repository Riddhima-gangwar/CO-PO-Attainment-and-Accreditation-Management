/**
 * Outcome360 Pure Mathematical Attainment Engine
 * Conforms to National Board of Accreditation (NBA) & ABET Outcome-Based Education (OBE) Guidelines
 */

export const DEFAULT_ATTAINMENT_CONFIG = {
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
  source: 'SYSTEM_DEFAULT' as const,
};

export interface QuestionScoreInput {
  marksObtained: number;
  status: string; // 'PRESENT', 'ABSENT', 'EXEMPT'
}

export interface QuestionAttainmentResult {
  questionNumber: string;
  maxMarks: number;
  targetMark: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  achievedCount: number;
  achievedPercentage: number;
  attainmentLevel: number; // 0, 1, 2, 3
  courseOutcomeCode: string;
}

export interface AssessmentCOScore {
  coCode: string;
  averageLevel: number;
  questionCount: number;
  questions: string[];
}

export interface FinalCOAttainmentResult {
  coCode: string;
  bloomLevel: string;
  targetBenchmarkPercentage: number;
  targetAttainmentLevel: number; // Institutional benchmark level, e.g. 2.0 or 2.2
  cieLevel: number; // From IA1, IA2, assignments
  seeLevel: number; // From Semester End Exam
  directAttainment: number; // w_cie * cie + w_see * see
  indirectAttainment: number | null; // From student exit surveys (null if pending)
  finalAttainment: number; // w_dir * direct + w_indir * indirect
  gap: number; // Target - Final
  isTargetMet: boolean;
  cqiActionRequired: boolean;
  recommendedCqiAction?: string;
}

export interface CourseAttainmentSummary {
  courseCode: string;
  academicYear: string;
  totalStudents: number;
  directWeightage: number; // e.g. 0.8
  indirectWeightage: number; // e.g. 0.2
  cieWeightage: number; // e.g. 0.4
  seeWeightage: number; // e.g. 0.6
  overallCourseAttainment: number; // 0 to 3 scale
  percentageScore: number; // (overall / 3.0) * 100
  targetsMetCount: number;
  targetsMissedCount: number;
  coResults: FinalCOAttainmentResult[];
}

/**
 * Calculates attainment for an individual question based on student scores
 */
export function classifyAssessmentGroup(
  type?: string | null,
  code?: string | null
): 'CIE' | 'SEE' | 'OTHER' {
  const normType = (type || '').trim().toUpperCase();
  const normCode = (code || '').trim().toUpperCase();

  if (normType === 'SEE' || normType === 'ETE' || normCode === 'SEE' || normCode === 'ETE') {
    return 'SEE';
  }
  if (
    normType === 'CIE' ||
    normType === 'CA' ||
    normType === 'MTE' ||
    normCode === 'CIE' ||
    normCode === 'MTE' ||
    /^CA-?[123]$/.test(normCode)
  ) {
    return 'CIE';
  }
  return 'OTHER';
}

export function calculateQuestionAttainment(
  questionNumber: string,
  maxMarks: number,
  coCode: string,
  scores: QuestionScoreInput[],
  targetThresholdRatio: number = DEFAULT_ATTAINMENT_CONFIG.targetThresholdRatio,
  levelRules = DEFAULT_ATTAINMENT_CONFIG.levelRules
): QuestionAttainmentResult {
  const targetMark = maxMarks * targetThresholdRatio;
  const totalEnrolled = scores.length;

  const presentScores = scores.filter((s) => s.status !== 'ABSENT' && s.status !== 'EXEMPT');
  const totalPresent = presentScores.length;
  const totalAbsent = totalEnrolled - totalPresent;

  const achievedCount = presentScores.filter((s) => s.marksObtained >= targetMark).length;
  const achievedPercentage = totalPresent > 0 ? (achievedCount / totalPresent) * 100 : 0;

  let attainmentLevel = 0;
  if (achievedPercentage >= levelRules.l3) {
    attainmentLevel = 3;
  } else if (achievedPercentage >= levelRules.l2) {
    attainmentLevel = 2;
  } else if (achievedPercentage >= levelRules.l1) {
    attainmentLevel = 1;
  } else {
    attainmentLevel = 0;
  }

  return {
    questionNumber,
    maxMarks,
    targetMark,
    totalEnrolled,
    totalPresent,
    totalAbsent,
    achievedCount,
    achievedPercentage: parseFloat(achievedPercentage.toFixed(2)),
    attainmentLevel,
    courseOutcomeCode: coCode,
  };
}

/**
 * Calculates Course Outcome attainment across an assessment's questions
 */
export function calculateAssessmentCOAttainment(
  questionResults: QuestionAttainmentResult[]
): Record<string, AssessmentCOScore> {
  const coGroupMap: Record<string, { sumLevels: number; questions: string[] }> = {};

  questionResults.forEach((q) => {
    if (!coGroupMap[q.courseOutcomeCode]) {
      coGroupMap[q.courseOutcomeCode] = { sumLevels: 0, questions: [] };
    }
    coGroupMap[q.courseOutcomeCode].sumLevels += q.attainmentLevel;
    coGroupMap[q.courseOutcomeCode].questions.push(q.questionNumber);
  });

  const res: Record<string, AssessmentCOScore> = {};
  Object.keys(coGroupMap).forEach((coCode) => {
    const group = coGroupMap[coCode];
    const avg = group.questions.length > 0 ? group.sumLevels / group.questions.length : 0;
    res[coCode] = {
      coCode,
      averageLevel: parseFloat(avg.toFixed(2)),
      questionCount: group.questions.length,
      questions: group.questions,
    };
  });

  return res;
}

/**
 * Combines CIE, SEE, and Indirect Surveys into final Course Attainment
 */
export function calculateCourseAttainmentPipeline({
  courseCode,
  academicYear,
  totalStudents,
  courseOutcomes,
  cieAssessmentResults, // array of assessment CO score maps
  seeAssessmentResult, // SEE assessment CO score map (or simulated if pending)
  indirectSurveyLevels, // CO code to survey score (0 to 3 scale)
  cieWeight = DEFAULT_ATTAINMENT_CONFIG.cieWeight,
  seeWeight = DEFAULT_ATTAINMENT_CONFIG.seeWeight,
  directWeight = DEFAULT_ATTAINMENT_CONFIG.directWeight,
  indirectWeight = DEFAULT_ATTAINMENT_CONFIG.indirectWeight,
}: {
  courseCode: string;
  academicYear: string;
  totalStudents: number;
  courseOutcomes: { code: string; bloomLevel: string; targetPercentage: number }[];
  cieAssessmentResults: Record<string, AssessmentCOScore>[];
  seeAssessmentResult?: Record<string, AssessmentCOScore>;
  indirectSurveyLevels?: Record<string, number>;
  cieWeight?: number;
  seeWeight?: number;
  directWeight?: number;
  indirectWeight?: number;
}): CourseAttainmentSummary {
  const coResults: FinalCOAttainmentResult[] = [];
  let targetsMetCount = 0;
  let targetsMissedCount = 0;
  let totalAttainmentSum = 0;

  courseOutcomes.forEach((co) => {
    // 1. Compute CIE level for this CO (average across all CIE assessments that tested this CO)
    let cieSum = 0;
    let cieCount = 0;
    cieAssessmentResults.forEach((assessmentMap) => {
      if (assessmentMap[co.code]) {
        cieSum += assessmentMap[co.code].averageLevel;
        cieCount += 1;
      }
    });
    const cieLevel = cieCount > 0 ? parseFloat((cieSum / cieCount).toFixed(2)) : 0;

    const hasCie = cieCount > 0;
    const hasSee = Boolean(seeAssessmentResult && seeAssessmentResult[co.code]);

    // 2. Compute SEE level for this CO (if SEE exam exists, otherwise estimate from CIE baseline when CIE exists)
    const seeLevel = hasSee
      ? seeAssessmentResult![co.code].averageLevel
      : hasCie
        ? Math.min(3.0, Math.max(0.0, parseFloat((cieLevel * 0.95 + 0.1).toFixed(2))))
        : 0;

    // 3. Direct Attainment = (CIE * cieWeight) + (SEE * seeWeight)
    const directAttainment =
      hasCie || hasSee
        ? parseFloat((cieLevel * cieWeight + seeLevel * seeWeight).toFixed(2))
        : 0;

    // 4. Indirect Attainment (null if no survey data exists)
    const indirectAttainment: number | null =
      !hasCie && !hasSee
        ? null
        : indirectSurveyLevels && indirectSurveyLevels[co.code] !== undefined
          ? indirectSurveyLevels[co.code]
          : null;

    // 5. Final Overall Attainment = (Direct * directWeight) + (Indirect * indirectWeight) when survey exists, else Direct only
    const finalAttainment =
      !hasCie && !hasSee
        ? 0
        : indirectAttainment !== null
          ? parseFloat((directAttainment * directWeight + indirectAttainment * indirectWeight).toFixed(2))
          : directAttainment;

    // Target benchmark level on 0-3 scale (e.g. 60% benchmark maps to 2.0 level target)
    const targetAttainmentLevel = parseFloat(((co.targetPercentage / 100) * 3.0).toFixed(1));
    const gap = parseFloat((targetAttainmentLevel - finalAttainment).toFixed(2));
    const isTargetMet = finalAttainment >= targetAttainmentLevel;

    if (isTargetMet) {
      targetsMetCount += 1;
    } else {
      targetsMissedCount += 1;
    }

    totalAttainmentSum += finalAttainment;

    // CQI Interventions
    let recommendedCqiAction: string | undefined;
    if (!isTargetMet) {
      if (co.bloomLevel.includes('ANALYZE') || co.bloomLevel.includes('CREATE')) {
        recommendedCqiAction = 'Introduce hands-on algorithmic simulation labs and peer code-review rubrics for higher-order Bloom levels.';
      } else {
        recommendedCqiAction = 'Conduct remedial problem-solving tutorials and reinforce prerequisite mathematical definitions.';
      }
    }

    coResults.push({
      coCode: co.code,
      bloomLevel: co.bloomLevel,
      targetBenchmarkPercentage: co.targetPercentage,
      targetAttainmentLevel,
      cieLevel,
      seeLevel,
      directAttainment,
      indirectAttainment,
      finalAttainment,
      gap,
      isTargetMet,
      cqiActionRequired: !isTargetMet,
      recommendedCqiAction,
    });
  });

  const overallCourseAttainment = coResults.length > 0
    ? parseFloat((totalAttainmentSum / coResults.length).toFixed(2))
    : 0;

  const percentageScore = parseFloat(((overallCourseAttainment / 3.0) * 100).toFixed(1));

  return {
    courseCode,
    academicYear,
    totalStudents,
    directWeightage: directWeight,
    indirectWeightage: indirectWeight,
    cieWeightage: cieWeight,
    seeWeightage: seeWeight,
    overallCourseAttainment,
    percentageScore,
    targetsMetCount,
    targetsMissedCount,
    coResults,
  };
}
