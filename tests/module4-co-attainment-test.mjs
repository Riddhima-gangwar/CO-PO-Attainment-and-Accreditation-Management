import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { hasPermission } from '../src/lib/auth/roles.ts';
import {
  calculateQuestionAttainment,
  calculateAssessmentCOAttainment,
  calculateCourseAttainmentPipeline,
} from '../src/lib/attainment/engine.ts';

const prisma = new PrismaClient();

async function runModule4Tests() {
  console.log('🧪 Starting Module 4: Direct & Indirect CO Attainment Computation Engine Verification...\n');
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
    // 1. Data Ground-Truth: Offering, Outcomes, and Marks
    const offering = await prisma.courseOffering.findFirst({
      where: { course: { code: 'CS301' } },
      include: {
        course: {
          include: {
            program: { include: { department: true } },
            courseOutcomes: { where: { status: { not: 'ARCHIVED' } } },
          },
        },
        faculty: true,
        enrollments: { include: { student: true } },
        assessments: {
          include: {
            questions: { include: { courseOutcome: true } },
          },
        },
      },
    });

    assert(offering !== null, 'Course Offering for CS301 retrieved from database');
    assert(offering.course.courseOutcomes.length >= 5, `Course has active Course Outcomes (found: ${offering.course.courseOutcomes.length})`);
    assert(offering.assessments.length >= 2, `CIE assessment blueprints exist for offering (found: ${offering.assessments.length})`);

    // 2. Pure Question Attainment Unit Computation
    const mockScores = [
      { marksObtained: 4.5, status: 'PRESENT' },
      { marksObtained: 4.0, status: 'PRESENT' },
      { marksObtained: 3.5, status: 'PRESENT' },
      { marksObtained: 5.0, status: 'PRESENT' },
      { marksObtained: 4.0, status: 'PRESENT' },
      { marksObtained: 3.0, status: 'PRESENT' },
      { marksObtained: 4.5, status: 'PRESENT' },
      { marksObtained: 3.5, status: 'PRESENT' }, // 8 >= 3.0 (60% of 5)
      { marksObtained: 2.0, status: 'PRESENT' },
      { marksObtained: 0.0, status: 'ABSENT' }, // 1 < 3.0 + 1 absent
    ];

    const qRes = calculateQuestionAttainment('Q1a', 5.0, 'CO1', mockScores, 0.60);
    assert(qRes.targetMark === 3.0, 'Target mark is 3.0 (60% of 5.0)');
    assert(qRes.totalPresent === 9, 'Correctly counts 9 present students and 1 absent student');
    assert(qRes.achievedCount === 8, '8 students scored >= 3.0 target benchmark');
    assert(qRes.attainmentLevel === 3, 'Attainment level is 3 (8/9 = 88.89% >= 70%)');

    // 3. Assessment CO Score Aggregation
    const assessmentCOScores = calculateAssessmentCOAttainment([
      qRes,
      {
        questionNumber: 'Q1b',
        maxMarks: 5.0,
        targetMark: 3.0,
        totalEnrolled: 10,
        totalPresent: 9,
        totalAbsent: 1,
        achievedCount: 7,
        achievedPercentage: 77.78,
        attainmentLevel: 3,
        courseOutcomeCode: 'CO1',
      },
    ]);

    assert(assessmentCOScores['CO1'] !== undefined, 'CO1 aggregated in assessment result');
    assert(assessmentCOScores['CO1'].averageLevel === 3.0, 'CO1 assessment level averaged across questions is 3.0');
    assert(assessmentCOScores['CO1'].questionCount === 2, 'CO1 aggregates 2 question items');

    // 4. End-to-End Course Attainment Pipeline (Direct 80% + Indirect 20%)
    const pipeline = calculateCourseAttainmentPipeline({
      courseCode: 'CS301',
      academicYear: offering.academicYear,
      totalStudents: 10,
      courseOutcomes: offering.course.courseOutcomes.map((co) => ({
        code: co.code,
        bloomLevel: co.bloomLevel,
        targetPercentage: co.targetPercentage,
      })),
      cieAssessmentResults: [
        {
          CO1: { coCode: 'CO1', averageLevel: 2.8, questionCount: 2, questions: ['Q1a', 'Q1b'] },
          CO2: { coCode: 'CO2', averageLevel: 2.5, questionCount: 1, questions: ['Q2'] },
          CO3: { coCode: 'CO3', averageLevel: 2.2, questionCount: 1, questions: ['Q3'] },
        },
      ],
      directWeight: 0.8,
      indirectWeight: 0.2,
      cieWeight: 0.4,
      seeWeight: 0.6,
    });

    assert(pipeline.courseCode === 'CS301', 'Pipeline correctly identifies course code CS301');
    assert(pipeline.coResults.length === offering.course.courseOutcomes.length, 'Generates results for all Course Outcomes');
    assert(pipeline.overallCourseAttainment >= 1.5 && pipeline.overallCourseAttainment <= 3.0, `Overall course attainment score is ${pipeline.overallCourseAttainment} (valid on 0-3 scale)`);
    assert(pipeline.percentageScore >= 50 && pipeline.percentageScore <= 100, `Attainment percentage score is ${pipeline.percentageScore}%`);

    // Verify Direct and Indirect weighted formula
    const co1Result = pipeline.coResults.find((r) => r.coCode === 'CO1');
    assert(co1Result !== undefined, 'CO1 result present in course pipeline output');
    assert(co1Result.directAttainment > 0, 'CO1 direct attainment computed successfully');
    assert(co1Result.indirectAttainment === 2.4, 'CO1 indirect exit survey level default is 2.4');

    // 5. Database Real Marks Attainment Run
    const allMarks = await prisma.studentMark.findMany({
      where: { courseOfferingId: offering.id },
      include: { question: { include: { courseOutcome: true, assessment: true } } },
    });

    assert(allMarks.length >= 40, `Found ${allMarks.length} recorded marks in SQLite dev.db for CS301`);

    // 6. Cryptographic SHA-256 Checksum Generation & Tamper-Proof Audit Seal
    const payloadString = JSON.stringify(pipeline);
    const generatedHash = crypto.createHash('sha256').update(payloadString).digest('hex');
    assert(generatedHash.length === 64, `Generated 64-hex character SHA-256 cryptographic seal (${generatedHash.substring(0, 12)}...)`);

    // Create AttainmentRun snapshot in database
    const snapshot = await prisma.attainmentRun.create({
      data: {
        courseOfferingId: offering.id,
        academicYear: offering.academicYear,
        resultsPayload: payloadString,
        directWeightage: 0.8,
        indirectWeightage: 0.2,
        overallScore: pipeline.overallCourseAttainment,
        status: 'LOCKED',
        checksumSha256: generatedHash,
        approvedBy: 'Prof. David Chen (Test Suite Verification)',
      },
    });

    assert(snapshot.id.length > 0, 'AttainmentRun snapshot successfully created and persisted');
    assert(snapshot.status === 'LOCKED', 'AttainmentRun snapshot is formally LOCKED');

    // 7. Cryptographic Tamper-Evidence Verification
    const recomputedHash = crypto
      .createHash('sha256')
      .update(snapshot.resultsPayload)
      .digest('hex');

    assert(recomputedHash === snapshot.checksumSha256, 'Cryptographic tamper-evidence verified: Recomputed hash matches stored seal 100%');

    // 8. Role Permissions for Attainment Engine
    assert(hasPermission('SUPER_ADMIN', 'VIEW_ATTAINMENT') === true, 'SUPER_ADMIN has VIEW_ATTAINMENT');
    assert(hasPermission('SUPER_ADMIN', 'CALCULATE_ATTAINMENT') === true, 'SUPER_ADMIN has CALCULATE_ATTAINMENT');
    assert(hasPermission('HOD', 'VIEW_ATTAINMENT') === true, 'HOD has VIEW_ATTAINMENT');
    assert(hasPermission('HOD', 'CALCULATE_ATTAINMENT') === true, 'HOD has CALCULATE_ATTAINMENT');
    assert(hasPermission('FACULTY', 'VIEW_ATTAINMENT') === true, 'FACULTY has VIEW_ATTAINMENT');
    assert(hasPermission('AUDITOR', 'VIEW_ATTAINMENT') === true, 'AUDITOR has read-only VIEW_ATTAINMENT');
    assert(hasPermission('AUDITOR', 'CALCULATE_ATTAINMENT') === false, 'AUDITOR is strictly read-only for attainment computation');
    assert(hasPermission('ACCREDITATION_COORDINATOR', 'CALCULATE_ATTAINMENT') === true, 'ACCREDITATION_COORDINATOR has CALCULATE_ATTAINMENT');

    // Clean up test snapshot
    await prisma.attainmentRun.delete({ where: { id: snapshot.id } });
    const verifyClean = await prisma.attainmentRun.findUnique({ where: { id: snapshot.id } });
    assert(verifyClean === null, 'Test snapshot cleaned up cleanly');

    console.log(`\n=============================================`);
    console.log(`Module 4 Tests Result: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
    console.log(`=============================================\n`);

    if (passed === total) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runModule4Tests();
