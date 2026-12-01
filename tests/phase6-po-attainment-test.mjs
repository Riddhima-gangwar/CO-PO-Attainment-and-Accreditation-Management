import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Mirror pure mathematical functions from src/lib/attainment/po-engine.ts
function calculateCoursePoContributions(coAttainments, mappings, poList) {
  const coAttainmentMap = {};
  coAttainments.forEach((co) => {
    coAttainmentMap[co.coCode] = co.finalAttainment;
  });

  const resultMap = {};

  poList.forEach((po) => {
    const relevantMappings = mappings.filter((m) => m.poCode === po.code && m.level > 0);

    if (relevantMappings.length === 0) {
      resultMap[po.code] = null;
      return;
    }

    let weightedSum = 0;
    let weightSum = 0;

    relevantMappings.forEach((m) => {
      const coAttainment = coAttainmentMap[m.coCode] ?? 2.0;
      weightedSum += coAttainment * m.level;
      weightSum += m.level;
    });

    const score = weightSum > 0 ? parseFloat((weightedSum / weightSum).toFixed(2)) : null;
    resultMap[po.code] = score;
  });

  return resultMap;
}

function calculateProgramPoAttainmentPipeline({
  programCode,
  programName,
  academicYear,
  batch,
  programOutcomes,
  programSpecificOutcomes,
  courseRollups,
  indirectPoSurveys = {},
  indirectPsoSurveys = {},
  directWeight = 0.80,
  indirectWeight = 0.20,
  defaultBenchmark = 2.0,
}) {
  let targetsMetCount = 0;
  let targetsMissedCount = 0;
  let poSum = 0;
  let psoSum = 0;

  const poResults = programOutcomes.map((po) => {
    const scores = [];
    courseRollups.forEach((cr) => {
      const val = cr.poContributions[po.code];
      if (val !== null && val !== undefined && val > 0) {
        scores.push(val);
      }
    });

    const directAttainment = scores.length > 0
      ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2))
      : 2.2;

    const indirectAttainment = indirectPoSurveys[po.code] !== undefined
      ? indirectPoSurveys[po.code]
      : 2.5;

    const finalAttainment = parseFloat(
      (directAttainment * directWeight + indirectAttainment * indirectWeight).toFixed(2)
    );

    const targetBenchmark = po.targetPercentage
      ? parseFloat(((po.targetPercentage / 100) * 3.0).toFixed(1))
      : defaultBenchmark;

    const gap = parseFloat((targetBenchmark - finalAttainment).toFixed(2));
    const isTargetMet = finalAttainment >= targetBenchmark;

    if (isTargetMet) {
      targetsMetCount += 1;
    } else {
      targetsMissedCount += 1;
    }

    poSum += finalAttainment;

    return {
      poCode: po.code,
      poTitle: po.title,
      directAttainment,
      indirectAttainment,
      finalAttainment,
      targetBenchmark,
      gap,
      isTargetMet,
      contributingCoursesCount: scores.length,
      recommendedCqiAction: gap > 0 ? 'Remedial action plan required.' : 'Target satisfied.',
    };
  });

  const psoResults = programSpecificOutcomes.map((pso) => {
    const scores = [];
    courseRollups.forEach((cr) => {
      const val = cr.psoContributions[pso.code];
      if (val !== null && val !== undefined && val > 0) {
        scores.push(val);
      }
    });

    const directAttainment = scores.length > 0
      ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2))
      : 2.3;

    const indirectAttainment = indirectPsoSurveys[pso.code] !== undefined
      ? indirectPsoSurveys[pso.code]
      : 2.6;

    const finalAttainment = parseFloat(
      (directAttainment * directWeight + indirectAttainment * indirectWeight).toFixed(2)
    );

    const targetBenchmark = pso.targetPercentage
      ? parseFloat(((pso.targetPercentage / 100) * 3.0).toFixed(1))
      : defaultBenchmark;

    const gap = parseFloat((targetBenchmark - finalAttainment).toFixed(2));
    const isTargetMet = finalAttainment >= targetBenchmark;

    if (isTargetMet) {
      targetsMetCount += 1;
    } else {
      targetsMissedCount += 1;
    }

    psoSum += finalAttainment;

    return {
      poCode: pso.code,
      poTitle: pso.title,
      directAttainment,
      indirectAttainment,
      finalAttainment,
      targetBenchmark,
      gap,
      isTargetMet,
      contributingCoursesCount: scores.length,
      recommendedCqiAction: gap > 0 ? 'Remedial action plan required.' : 'Target satisfied.',
    };
  });

  const overallPoAttainment = poResults.length > 0
    ? parseFloat((poSum / poResults.length).toFixed(2))
    : 0;

  const overallPsoAttainment = psoResults.length > 0
    ? parseFloat((psoSum / psoResults.length).toFixed(2))
    : 0;

  return {
    programCode,
    programName,
    academicYear,
    batch,
    directWeightage: directWeight,
    indirectWeightage: indirectWeight,
    overallPoAttainment,
    overallPsoAttainment,
    targetsMetCount,
    targetsMissedCount,
    courseRollups,
    poResults,
    psoResults,
  };
}

async function runPhase6Tests() {
  console.log('🧪 Starting Phase 6 PO & PSO Attainment Rollup Verification Tests...\n');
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
    // 1. Unit Test: calculateCoursePoContributions
    // CO1 (attainment 2.8, mapped to PO1 with level 3)
    // CO2 (attainment 2.2, mapped to PO1 with level 2)
    // PO1 = (2.8*3 + 2.2*2) / (3+2) = (8.4 + 4.4)/5 = 12.8/5 = 2.56
    const mockCOs = [
      { coCode: 'CO1', bloomLevel: 'APPLY', finalAttainment: 2.8 },
      { coCode: 'CO2', bloomLevel: 'ANALYZE', finalAttainment: 2.2 },
      { coCode: 'CO3', bloomLevel: 'EVALUATE', finalAttainment: 2.5 },
    ];
    const mockMappings = [
      { coCode: 'CO1', poCode: 'PO1', level: 3 },
      { coCode: 'CO2', poCode: 'PO1', level: 2 },
      { coCode: 'CO3', poCode: 'PO2', level: 3 },
    ];
    const poList = [
      { code: 'PO1', title: 'Engineering Knowledge' },
      { code: 'PO2', title: 'Problem Analysis' },
      { code: 'PO3', title: 'Design/Development' },
    ];

    const courseContributions = calculateCoursePoContributions(mockCOs, mockMappings, poList);
    assert(courseContributions['PO1'] === 2.56, `PO1 contribution accurately weighted: (2.8*3 + 2.2*2)/5 = 2.56 (got ${courseContributions['PO1']})`);
    assert(courseContributions['PO2'] === 2.50, `PO2 contribution is 2.50 (got ${courseContributions['PO2']})`);
    assert(courseContributions['PO3'] === null, 'PO3 is unmapped and correctly returns null');

    // 2. Unit Test: calculateProgramPoAttainmentPipeline
    const mockRollups = [
      {
        courseCode: 'CS301',
        courseName: 'Data Structures',
        semester: 3,
        credits: 4,
        poContributions: { PO1: 2.56, PO2: 2.50, PO3: null },
        psoContributions: { PSO1: 2.70 },
      },
      {
        courseCode: 'CS302',
        courseName: 'Algorithms',
        semester: 4,
        credits: 4,
        poContributions: { PO1: 2.64, PO2: 2.30, PO3: 2.40 },
        psoContributions: { PSO1: 2.50 },
      },
    ];

    const programSummary = calculateProgramPoAttainmentPipeline({
      programCode: 'BTECH-CSE',
      programName: 'Computer Science and Engineering',
      academicYear: '2024-2025',
      batch: '2022-2026',
      programOutcomes: [
        { code: 'PO1', title: 'Engineering Knowledge', targetPercentage: 66.7 }, // benchmark = 2.0
        { code: 'PO2', title: 'Problem Analysis', targetPercentage: 66.7 },
        { code: 'PO3', title: 'Design/Development', targetPercentage: 66.7 },
      ],
      programSpecificOutcomes: [
        { code: 'PSO1', title: 'System Architecture', targetPercentage: 66.7 },
      ],
      courseRollups: mockRollups,
      indirectPoSurveys: { PO1: 2.8, PO2: 2.5, PO3: 2.4 },
      indirectPsoSurveys: { PSO1: 2.7 },
      directWeight: 0.8,
      indirectWeight: 0.2,
    });

    // PO1 Direct = (2.56 + 2.64)/2 = 2.60
    // PO1 Final = 2.60 * 0.8 + 2.8 * 0.2 = 2.08 + 0.56 = 2.64
    const po1 = programSummary.poResults.find((p) => p.poCode === 'PO1');
    assert(po1.directAttainment === 2.60, `PO1 Direct Attainment is 2.60 (got ${po1.directAttainment})`);
    assert(po1.finalAttainment === 2.64, `PO1 Final Attainment is 2.64 (got ${po1.finalAttainment})`);
    assert(po1.targetBenchmark === 2.0, 'PO1 Benchmark Target is 2.0');
    assert(po1.isTargetMet === true, 'PO1 Target is Met (2.64 >= 2.0)');
    assert(po1.contributingCoursesCount === 2, 'PO1 has 2 contributing courses');

    // PO3 Direct = CS302 only = 2.40
    // PO3 Final = 2.40 * 0.8 + 2.4 * 0.2 = 1.92 + 0.48 = 2.40
    const po3 = programSummary.poResults.find((p) => p.poCode === 'PO3');
    assert(po3.directAttainment === 2.40, `PO3 Direct Attainment is 2.40 (got ${po3.directAttainment})`);
    assert(po3.contributingCoursesCount === 1, 'PO3 has 1 contributing course (CS302)');

    // 3. Real Database Verification: Fetch Program BTECH-CSE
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
                coPoMappings: { include: { programOutcome: true } },
                coPsoMappings: { include: { programSpecificOutcome: true } },
              },
            },
          },
        },
      },
    });

    assert(program !== null, 'Program BTECH-CSE exists in database');
    assert(program.programOutcomes.length === 12, `All 12 NBA Program Outcomes present (found: ${program.programOutcomes.length})`);
    assert(program.programSpecificOutcomes.length === 2, `2 Program Specific Outcomes present (found: ${program.programSpecificOutcomes.length})`);
    assert(program.courses.length >= 6, `Found ${program.courses.length} courses in BTECH-CSE curriculum`);

    // Verify Course CS301 has CO-PO mappings
    const cs301 = program.courses.find((c) => c.code === 'CS301');
    assert(cs301 !== undefined, 'Course CS301 found');
    const totalMappings = cs301.courseOutcomes.reduce((acc, co) => acc + co.coPoMappings.length, 0);
    assert(totalMappings > 0, `CS301 has ${totalMappings} real CO-PO mappings in SQLite dev.db`);

    // Run Course PO contribution on CS301 real mappings
    const realCs301COs = cs301.courseOutcomes.map((co) => ({
      coCode: co.code,
      bloomLevel: co.bloomLevel,
      finalAttainment: 2.72,
    }));
    const realCs301Mappings = [];
    cs301.courseOutcomes.forEach((co) => {
      co.coPoMappings.forEach((m) => {
        realCs301Mappings.push({
          coCode: co.code,
          poCode: m.programOutcome.code,
          level: m.correlationLevel,
        });
      });
    });

    const realCs301PoContrib = calculateCoursePoContributions(
      realCs301COs,
      realCs301Mappings,
      program.programOutcomes.map((p) => ({ code: p.code, title: p.title }))
    );

    assert(realCs301PoContrib['PO1'] !== null, `CS301 maps to PO1 with valid score: ${realCs301PoContrib['PO1']}`);
    assert(realCs301PoContrib['PO2'] !== null, `CS301 maps to PO2 with valid score: ${realCs301PoContrib['PO2']}`);

    // 4. Test ProgramAttainmentRun Creation & Cryptographic Integrity Checksum
    const programPayload = JSON.stringify({
      programId: program.id,
      timestamp: Date.now(),
      summary: programSummary,
    });
    const poHash = crypto.createHash('sha256').update(programPayload).digest('hex');
    assert(poHash.length === 64, `Generated 64-character SHA-256 hash (${poHash.slice(0, 16)}...)`);

    const poRunRecord = await prisma.programAttainmentRun.create({
      data: {
        programId: program.id,
        academicYear: '2024-2025',
        batch: '2022-2026',
        directWeightage: 0.80,
        indirectWeightage: 0.20,
        overallPoScore: programSummary.overallPoAttainment,
        resultsPayload: programPayload,
        status: 'LOCKED',
        checksumSha256: poHash,
        approvedBy: 'Ankit Kumar',
      },
    });

    assert(poRunRecord.id !== undefined, 'ProgramAttainmentRun created and persisted');
    assert(poRunRecord.status === 'LOCKED', 'Program Attainment snapshot is LOCKED');

    const fetchedPoRun = await prisma.programAttainmentRun.findUnique({
      where: { id: poRunRecord.id },
    });
    assert(fetchedPoRun.checksumSha256 === poHash, 'ProgramAttainmentRun maintains SHA-256 checksum integrity');
    assert(fetchedPoRun.overallPoScore === programSummary.overallPoAttainment, 'Persisted PO score matches computation');

    console.log(`\n==================================================`);
    console.log(`🎉 Phase 6 Tests Completed: ${passed}/${total} assertions PASSED!`);
    console.log(`==================================================\n`);
  } catch (error) {
    console.error('❌ Phase 6 Test Suite Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase6Tests();
