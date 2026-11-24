import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { hasPermission } from '../src/lib/auth/roles.ts';
import {
  calculateCoursePoContributions,
  calculateProgramPoAttainmentPipeline,
} from '../src/lib/attainment/po-engine.ts';

const prisma = new PrismaClient();

async function runModule5Tests() {
  console.log('🧪 Starting Module 5: Program Outcomes (PO) & PSOs Attainment Rollup Engine Verification...\n');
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
    // 1. Data Ground-Truth: Program, Department, POs and PSOs
    const program = await prisma.program.findFirst({
      where: { code: 'BTECH-CSE' },
      include: {
        department: { include: { institution: true } },
        programOutcomes: { orderBy: { code: 'asc' } },
        programSpecificOutcomes: { orderBy: { code: 'asc' } },
        courses: {
          include: {
            courseOutcomes: {
              include: {
                coPoMappings: true,
                coPsoMappings: true,
              },
            },
          },
        },
      },
    });

    assert(program !== null, 'Academic Program BTECH-CSE found in database');
    assert(
      program.department.institution.name.includes('Lovely Professional University'),
      `Institutional re-anchoring verified: ${program.department.institution.name}`
    );
    assert(program.programOutcomes.length === 12, `NBA POs 1–12 seeded (found: ${program.programOutcomes.length})`);
    assert(program.programSpecificOutcomes.length >= 2, `PSOs seeded (found: ${program.programSpecificOutcomes.length})`);
    assert(program.courses.length >= 6, `Curriculum courses exist in BTECH-CSE (found: ${program.courses.length})`);

    // 2. Pure Mathematical Unit Test: Course PO Contribution Rollup
    // Formula: Course PO Score = sum(CO_Attainment * Mapping_Level) / sum(Mapping_Level)
    const mockCoAttainments = [
      { coCode: 'CO1', bloomLevel: 'L4_ANALYZE', finalAttainment: 2.80 },
      { coCode: 'CO2', bloomLevel: 'L3_APPLY', finalAttainment: 2.50 },
      { coCode: 'CO3', bloomLevel: 'L3_APPLY', finalAttainment: 2.20 },
      { coCode: 'CO4', bloomLevel: 'L5_EVALUATE', finalAttainment: 2.60 },
      { coCode: 'CO5', bloomLevel: 'L6_CREATE', finalAttainment: 2.40 },
    ];

    const mockMappings = [
      // PO1 mapped to CO1 (lvl 3), CO2 (lvl 3), CO3 (lvl 3)
      // Weighted sum = (2.8*3 + 2.5*3 + 2.2*3) = 8.4 + 7.5 + 6.6 = 22.5
      // Weight sum = 3 + 3 + 3 = 9 => 22.5 / 9 = 2.50
      { coCode: 'CO1', poCode: 'PO1', level: 3 },
      { coCode: 'CO2', poCode: 'PO1', level: 3 },
      { coCode: 'CO3', poCode: 'PO1', level: 3 },
      // PO2 mapped to CO1 (lvl 3), CO2 (lvl 2)
      // Weighted sum = (2.8*3 + 2.5*2) = 8.4 + 5.0 = 13.4
      // Weight sum = 3 + 2 = 5 => 13.4 / 5 = 2.68
      { coCode: 'CO1', poCode: 'PO2', level: 3 },
      { coCode: 'CO2', poCode: 'PO2', level: 2 },
    ];

    const poList = [
      { code: 'PO1', title: 'Engineering Knowledge' },
      { code: 'PO2', title: 'Problem Analysis' },
      { code: 'PO3', title: 'Design/Development of Solutions' }, // Unmapped
    ];

    const coursePoScores = calculateCoursePoContributions(mockCoAttainments, mockMappings, poList);

    assert(coursePoScores['PO1'] === 2.5, `PO1 contribution correctly computed: expected 2.50, got ${coursePoScores['PO1']}`);
    assert(coursePoScores['PO2'] === 2.68, `PO2 contribution correctly computed: expected 2.68, got ${coursePoScores['PO2']}`);
    assert(coursePoScores['PO3'] === null, 'Unmapped PO3 returns null in course contributions');

    // 3. Program Attainment Pipeline Rollup
    const mockCourseRollups = [
      {
        courseCode: 'CS301',
        courseName: 'Data Structures',
        semester: 3,
        credits: 4.0,
        poContributions: { PO1: 2.50, PO2: 2.68, PO3: 2.40 },
        psoContributions: { PSO1: 2.70, PSO2: 2.60 },
      },
      {
        courseCode: 'CS302',
        courseName: 'Database Systems',
        semester: 3,
        credits: 4.0,
        poContributions: { PO1: 2.60, PO2: 2.52, PO3: 2.50 },
        psoContributions: { PSO1: 2.80, PSO2: 2.40 },
      },
      {
        courseCode: 'CS401',
        courseName: 'Operating Systems',
        semester: 4,
        credits: 4.0,
        poContributions: { PO1: 2.40, PO2: 2.60, PO3: null },
        psoContributions: { PSO1: 2.60, PSO2: null },
      },
    ];

    const pipelineResult = calculateProgramPoAttainmentPipeline({
      programCode: 'BTECH-CSE',
      programName: 'B.Tech Computer Science & Engineering',
      academicYear: '2024-2025',
      batch: '2022-2026',
      programOutcomes: [
        { code: 'PO1', title: 'Engineering Knowledge', description: 'Desc 1', targetPercentage: 66.7 }, // Target = 2.0
        { code: 'PO2', title: 'Problem Analysis', description: 'Desc 2', targetPercentage: 66.7 },
        { code: 'PO3', title: 'Design/Development', description: 'Desc 3', targetPercentage: 66.7 },
      ],
      programSpecificOutcomes: [
        { code: 'PSO1', title: 'Enterprise Software', description: 'Desc PSO1', targetPercentage: 66.7 },
        { code: 'PSO2', title: 'Intelligent Systems', description: 'Desc PSO2', targetPercentage: 66.7 },
      ],
      courseRollups: mockCourseRollups,
      directWeight: 0.80,
      indirectWeight: 0.20,
      indirectPoSurveys: { PO1: 2.60, PO2: 2.70, PO3: 2.50 },
      indirectPsoSurveys: { PSO1: 2.80, PSO2: 2.50 },
    });

    // PO1 Direct Mean = (2.50 + 2.60 + 2.40) / 3 = 2.50
    // PO1 Final = 2.50 * 0.8 + 2.60 * 0.2 = 2.00 + 0.52 = 2.52
    const po1Result = pipelineResult.poResults.find((p) => p.poCode === 'PO1');
    assert(po1Result !== undefined, 'PO1 present in pipeline output');
    assert(po1Result.directAttainment === 2.50, `PO1 direct attainment is 2.50 (got: ${po1Result.directAttainment})`);
    assert(po1Result.finalAttainment === 2.52, `PO1 final weighted attainment is 2.52 (got: ${po1Result.finalAttainment})`);
    assert(po1Result.isTargetMet === true, 'PO1 meets target benchmark (2.52 >= 2.0)');
    assert(po1Result.contributingCoursesCount === 3, 'PO1 aggregates 3 contributing courses');

    // PO3 only contributed by CS301 (2.40) and CS302 (2.50) -> Mean = 2.45
    // PO3 Final = 2.45 * 0.8 + 2.50 * 0.2 = 1.96 + 0.50 = 2.46
    const po3Result = pipelineResult.poResults.find((p) => p.poCode === 'PO3');
    assert(po3Result.contributingCoursesCount === 2, `PO3 aggregates exactly 2 mapped courses (got: ${po3Result.contributingCoursesCount})`);
    assert(po3Result.directAttainment === 2.45, `PO3 direct attainment is 2.45 (got: ${po3Result.directAttainment})`);

    // PSO1 Direct Mean = (2.70 + 2.80 + 2.60) / 3 = 2.70
    // PSO1 Final = 2.70 * 0.8 + 2.80 * 0.2 = 2.16 + 0.56 = 2.72
    const pso1Result = pipelineResult.psoResults.find((p) => p.poCode === 'PSO1');
    assert(pso1Result !== undefined, 'PSO1 present in pipeline output');
    assert(pso1Result.directAttainment === 2.70, `PSO1 direct attainment is 2.70 (got: ${pso1Result.directAttainment})`);
    assert(pso1Result.finalAttainment === 2.72, `PSO1 final weighted attainment is 2.72 (got: ${pso1Result.finalAttainment})`);

    // 4. Role Permissions Verification
    assert(hasPermission('SUPER_ADMIN', 'VIEW_ATTAINMENT') === true, 'SUPER_ADMIN can view attainment');
    assert(hasPermission('SUPER_ADMIN', 'CALCULATE_ATTAINMENT') === true, 'SUPER_ADMIN can calculate attainment');
    assert(hasPermission('HOD', 'VIEW_ATTAINMENT') === true, 'HOD can view attainment');
    assert(hasPermission('HOD', 'CALCULATE_ATTAINMENT') === true, 'HOD can calculate attainment');
    assert(hasPermission('ACCREDITATION_COORDINATOR', 'VIEW_ATTAINMENT') === true, 'ACCREDITATION_COORDINATOR can view attainment');
    assert(hasPermission('AUDITOR', 'VIEW_ATTAINMENT') === true, 'AUDITOR can view attainment (read-only audit)');
    assert(hasPermission('AUDITOR', 'ENTER_MARKS') === false, 'AUDITOR is strictly denied marks entry or write permissions');

    // 5. Cryptographic SHA-256 Tamper Evidence Test
    const testPayload = JSON.stringify(pipelineResult);
    const originalChecksum = crypto.createHash('sha256').update(testPayload).digest('hex');

    assert(originalChecksum.length === 64, `SHA-256 Checksum generated (64 hex characters): ${originalChecksum.slice(0, 16)}...`);

    // Recompute on same payload
    const recomputedChecksum = crypto.createHash('sha256').update(testPayload).digest('hex');
    assert(recomputedChecksum === originalChecksum, 'Deterministic cryptographic verification matches exactly');

    // Simulate tampering by altering 1 character
    const tamperedPayload = testPayload.replace('"overallPoAttainment"', '"overallPoAttainment_tampered"');
    const tamperedChecksum = crypto.createHash('sha256').update(tamperedPayload).digest('hex');
    assert(tamperedChecksum !== originalChecksum, 'Tamper detected: altering payload produces mismatched SHA-256 hash');

    // 6. Database Snapshot Lifecycle: ProgramAttainmentRun
    const testRun = await prisma.programAttainmentRun.create({
      data: {
        programId: program.id,
        academicYear: '2024-2025',
        batch: '2022-2026',
        directWeightage: 0.8,
        indirectWeightage: 0.2,
        overallPoScore: pipelineResult.overallPoAttainment,
        resultsPayload: testPayload,
        status: 'LOCKED',
        checksumSha256: originalChecksum,
        approvedBy: 'Dr. Rajiv Sharma (Accreditation Coordinator)',
      },
    });

    assert(testRun.id !== undefined, `ProgramAttainmentRun created in database with id: ${testRun.id}`);
    assert(testRun.checksumSha256 === originalChecksum, 'Stored checksum matches computed checksum');
    assert(testRun.status === 'LOCKED', 'Status initialized to LOCKED');

    // Verify stored record
    const retrieved = await prisma.programAttainmentRun.findUnique({
      where: { id: testRun.id },
    });
    const verifiedHash = crypto.createHash('sha256').update(retrieved.resultsPayload).digest('hex');
    assert(verifiedHash === retrieved.checksumSha256, 'Live cryptographic verification of database record successful');

    // Test unfreezing
    const unlocked = await prisma.programAttainmentRun.update({
      where: { id: testRun.id },
      data: { status: 'DRAFT' },
    });
    assert(unlocked.status === 'DRAFT', 'Successfully unlocked record to DRAFT status');

    // Clean up test run
    await prisma.programAttainmentRun.delete({
      where: { id: testRun.id },
    });
    console.log('  🧹 Cleaned up temporary test ProgramAttainmentRun record');

  } catch (error) {
    console.error('Test execution error:', error);
    assert(false, `Unexpected exception: ${error.message}`);
  } finally {
    await prisma.$disconnect();
    console.log(`\n📊 Module 5 PO Attainment Test Results: ${passed}/${total} assertions passed.\n`);
    if (passed < total) {
      process.exit(1);
    }
  }
}

runModule5Tests();
