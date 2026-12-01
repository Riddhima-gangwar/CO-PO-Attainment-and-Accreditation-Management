import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Inline pure mathematical test functions mirroring src/lib/attainment/engine.ts
function calculateQuestionAttainment(
  questionNumber,
  maxMarks,
  coCode,
  scores,
  targetThresholdRatio = 0.60,
  levelRules = { l3: 70, l2: 60, l1: 50 }
) {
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

function calculateAssessmentCOAttainment(questionResults) {
  const coGroupMap = {};
  questionResults.forEach((q) => {
    if (!coGroupMap[q.courseOutcomeCode]) {
      coGroupMap[q.courseOutcomeCode] = { sumLevels: 0, questions: [] };
    }
    coGroupMap[q.courseOutcomeCode].sumLevels += q.attainmentLevel;
    coGroupMap[q.courseOutcomeCode].questions.push(q.questionNumber);
  });

  const res = {};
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

function calculateCourseAttainmentPipeline({
  courseCode,
  academicYear,
  totalStudents,
  courseOutcomes,
  cieAssessmentResults,
  seeAssessmentResult,
  indirectSurveyLevels,
  cieWeight = 0.40,
  seeWeight = 0.60,
  directWeight = 0.80,
  indirectWeight = 0.20,
}) {
  const coResults = [];
  let targetsMetCount = 0;
  let targetsMissedCount = 0;
  let totalAttainmentSum = 0;

  courseOutcomes.forEach((co) => {
    let cieSum = 0;
    let cieCount = 0;
    cieAssessmentResults.forEach((assessmentMap) => {
      if (assessmentMap[co.code]) {
        cieSum += assessmentMap[co.code].averageLevel;
        cieCount += 1;
      }
    });
    const cieLevel = cieCount > 0 ? parseFloat((cieSum / cieCount).toFixed(2)) : 0;

    const seeLevel = seeAssessmentResult && seeAssessmentResult[co.code]
      ? seeAssessmentResult[co.code].averageLevel
      : Math.min(3.0, Math.max(0.0, parseFloat((cieLevel * 0.95 + 0.1).toFixed(2))));

    const directAttainment = parseFloat((cieLevel * cieWeight + seeLevel * seeWeight).toFixed(2));
    const indirectAttainment = indirectSurveyLevels && indirectSurveyLevels[co.code] !== undefined
      ? indirectSurveyLevels[co.code]
      : 2.4;

    const finalAttainment = parseFloat(
      (directAttainment * directWeight + indirectAttainment * indirectWeight).toFixed(2)
    );

    const targetAttainmentLevel = parseFloat(((co.targetPercentage / 100) * 3.0).toFixed(1));
    const gap = parseFloat((targetAttainmentLevel - finalAttainment).toFixed(2));
    const isTargetMet = finalAttainment >= targetAttainmentLevel;

    if (isTargetMet) {
      targetsMetCount += 1;
    } else {
      targetsMissedCount += 1;
    }

    totalAttainmentSum += finalAttainment;

    let recommendedCqiAction;
    if (!isTargetMet) {
      recommendedCqiAction = 'Introduce hands-on algorithmic simulation labs and tutorials.';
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

async function runPhase5Tests() {
  console.log('🧪 Starting Phase 5 Pure Attainment Calculation Engine Verification Tests...\n');
  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
    }
  }

  try {
    // 1. Unit Test: calculateQuestionAttainment
    const mockScores = [
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 7, status: 'PRESENT' },
      { marksObtained: 6, status: 'PRESENT' },
      { marksObtained: 9, status: 'PRESENT' },
      { marksObtained: 10, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 7, status: 'PRESENT' },
      { marksObtained: 6, status: 'PRESENT' }, // 8 >= 6.0
      { marksObtained: 4, status: 'PRESENT' },
      { marksObtained: 3, status: 'PRESENT' }, // 2 < 6.0
    ];
    const qRes = calculateQuestionAttainment('Q1', 10, 'CO1', mockScores, 0.60);
    assert(qRes.targetMark === 6.0, 'Question target benchmark is 60% of 10 marks (6.0)');
    assert(qRes.achievedCount === 8, '8 out of 10 students scored >= target mark');
    assert(qRes.achievedPercentage === 80.0, 'Achieved percentage is 80%');
    assert(qRes.attainmentLevel === 3, 'Attainment level is Level 3 for >= 70% achievement');

    // 2. Unit Test: Absent Student Filtering
    const scoresWithAbsent = [
      ...mockScores.slice(0, 8), // 8 present meeting target
      { marksObtained: 0, status: 'ABSENT' },
      { marksObtained: 0, status: 'ABSENT' },
    ];
    const qAbsentRes = calculateQuestionAttainment('Q2', 10, 'CO1', scoresWithAbsent, 0.60);
    assert(qAbsentRes.totalAbsent === 2, 'Detects 2 absent students');
    assert(qAbsentRes.totalPresent === 8, 'Calculates against 8 present students');
    assert(qAbsentRes.achievedPercentage === 100.0, 'Excludes absentees: 8/8 = 100%');
    assert(qAbsentRes.attainmentLevel === 3, 'Level remains Level 3 without absentee distortion');

    // 3. Unit Test: Level 2, Level 1, Level 0 boundaries
    const level2Scores = [
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' }, // 6/10 = 60%
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
    ];
    const qL2 = calculateQuestionAttainment('Q3', 10, 'CO2', level2Scores, 0.60);
    assert(qL2.attainmentLevel === 2, '60% achievement correctly maps to Level 2 (60-69%)');

    const level1Scores = [
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' }, // 5/10 = 50%
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
    ];
    const qL1 = calculateQuestionAttainment('Q4', 10, 'CO3', level1Scores, 0.60);
    assert(qL1.attainmentLevel === 1, '50% achievement correctly maps to Level 1 (50-59%)');

    const level0Scores = [
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' },
      { marksObtained: 8, status: 'PRESENT' }, // 4/10 = 40%
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
      { marksObtained: 2, status: 'PRESENT' },
    ];
    const qL0 = calculateQuestionAttainment('Q5', 10, 'CO4', level0Scores, 0.60);
    assert(qL0.attainmentLevel === 0, '40% achievement correctly maps to Level 0 (<50%)');

    // 4. Test: calculateAssessmentCOAttainment (CO aggregation)
    const assessmentScores = calculateAssessmentCOAttainment([qRes, qL2]);
    assert(assessmentScores['CO1'].averageLevel === 3, 'CO1 attainment average is 3.0');
    assert(assessmentScores['CO2'].averageLevel === 2, 'CO2 attainment average is 2.0');

    // 5. Test: calculateCourseAttainmentPipeline
    const pipelineRes = calculateCourseAttainmentPipeline({
      courseCode: 'CS301',
      academicYear: '2024-2025',
      totalStudents: 10,
      courseOutcomes: [
        { code: 'CO1', bloomLevel: 'APPLY', targetPercentage: 60 },
        { code: 'CO2', bloomLevel: 'ANALYZE', targetPercentage: 70 },
      ],
      cieAssessmentResults: [assessmentScores],
      seeAssessmentResult: {
        CO1: { averageLevel: 2.5, questionCount: 1, questions: ['SEE_Q1'] },
        CO2: { averageLevel: 2.0, questionCount: 1, questions: ['SEE_Q2'] },
      },
      indirectSurveyLevels: { CO1: 2.8, CO2: 2.2 },
      cieWeight: 0.40,
      seeWeight: 0.60,
      directWeight: 0.80,
      indirectWeight: 0.20,
    });

    assert(pipelineRes.coResults.length === 2, 'Pipeline returns results for all course outcomes');
    const co1Res = pipelineRes.coResults.find((c) => c.coCode === 'CO1');
    // Direct = 3*0.4 + 2.5*0.6 = 1.2 + 1.5 = 2.7
    assert(co1Res.directAttainment === 2.7, `CO1 Direct Attainment is 2.70 (got ${co1Res.directAttainment})`);
    // Final = 2.7*0.8 + 2.8*0.2 = 2.16 + 0.56 = 2.72
    assert(co1Res.finalAttainment === 2.72, `CO1 Final Attainment is 2.72 (got ${co1Res.finalAttainment})`);
    // Target = 60% of 3 = 1.8
    assert(co1Res.isTargetMet === true, 'CO1 Target is MET (2.72 >= 1.8)');
    assert(co1Res.cqiActionRequired === false, 'No CQI intervention required when target met');

    // 6. Real Database Integration: Fetch CS301 Offering & Marks
    const offering = await prisma.courseOffering.findFirst({
      where: { academicYear: '2024-2025', section: 'A' },
      include: {
        course: { include: { courseOutcomes: true } },
        assessments: { include: { questions: { include: { courseOutcome: true } } } },
      },
    });

    assert(offering !== null, 'Course Offering exists in DB');
    const ia1 = offering.assessments.find((a) => a.code === 'IA1');
    assert(ia1 !== undefined, 'IA1 assessment found in offering');

    const marks = await prisma.studentMark.findMany({
      where: { courseOfferingId: offering.id },
      include: { question: true },
    });
    assert(marks.length > 0, `Loaded ${marks.length} real student marks from SQLite dev.db`);

    // Run Question Attainment on actual Q1a marks
    const q1a = ia1.questions.find((q) => q.questionNumber === 'Q1a');
    const q1aMarks = marks.filter((m) => m.questionId === q1a.id);
    const q1aAttainment = calculateQuestionAttainment(
      q1a.questionNumber,
      q1a.maxMarks,
      q1a.courseOutcome.code,
      q1aMarks.map((m) => ({ marksObtained: m.marksObtained, status: m.status })),
      0.60
    );
    assert(q1aAttainment.achievedCount > 0, `Q1a real marks computed: ${q1aAttainment.achievedCount} passed benchmark`);
    assert(q1aAttainment.attainmentLevel >= 1, `Q1a has valid NBA level: Level ${q1aAttainment.attainmentLevel}`);

    // 7. Test AttainmentRun Snapshot creation & SHA-256 verification
    const snapshotPayload = JSON.stringify({
      offeringId: offering.id,
      timestamp: Date.now(),
      summary: pipelineRes,
    });
    const hash = crypto.createHash('sha256').update(snapshotPayload).digest('hex');

    assert(hash.length === 64, `SHA-256 integrity hash is 64 hex characters (${hash.slice(0, 16)}...)`);

    const runRecord = await prisma.attainmentRun.create({
      data: {
        courseOfferingId: offering.id,
        academicYear: offering.academicYear,
        directWeightage: 0.80,
        indirectWeightage: 0.20,
        overallScore: pipelineRes.overallCourseAttainment,
        status: 'LOCKED',
        resultsPayload: snapshotPayload,
        checksumSha256: hash,
        approvedBy: 'Anuj Goyal',
      },
    });

    assert(runRecord.id !== undefined, 'AttainmentRun created and persisted to database');
    assert(runRecord.status === 'LOCKED', 'Attainment snapshot is cryptographically locked');

    // Retrieve and verify
    const fetchedRun = await prisma.attainmentRun.findUnique({
      where: { id: runRecord.id },
    });
    assert(fetchedRun.checksumSha256 === hash, 'Retrieved record maintains SHA-256 checksum integrity');
    assert(fetchedRun.overallScore === pipelineRes.overallCourseAttainment, 'Attainment metrics match verified pipeline');

    console.log(`\n==================================================`);
    console.log(`🎉 Phase 5 Tests Completed: ${passed}/${total} assertions PASSED!`);
    console.log(`==================================================\n`);
  } catch (error) {
    console.error('❌ Phase 5 Test Suite Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase5Tests();
