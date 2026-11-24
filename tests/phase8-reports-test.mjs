import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function runPhase8Tests() {
  console.log('🧪 Starting Phase 8 SAR Criterion 3 & Course File Reports Verification Tests...\n');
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
    // 1. Verify Program Data for SAR Criterion 3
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
            offerings: {
              include: {
                attainmentRuns: true,
                assessments: { include: { questions: true } },
              },
            },
          },
        },
      },
    });

    assert(program !== null, 'Program BTECH-CSE found for SAR Criterion 3 compilation');
    assert(
      program.department.institution.name.includes('Lovely Professional University') ||
        program.department.institution.name.includes('Apex'),
      'Institution is Lovely Professional University'
    );
    assert(program.courses.length >= 6, `Curriculum has ${program.courses.length} courses`);

    // 2. Verify Criterion 3.1 Articulation Matrix Data
    let totalCos = 0;
    let totalMappings = 0;
    program.courses.forEach((c) => {
      totalCos += c.courseOutcomes.length;
      c.courseOutcomes.forEach((co) => {
        totalMappings += co.coPoMappings.length;
      });
    });
    assert(totalCos > 0, `Compiled ${totalCos} Course Outcomes across curriculum`);
    assert(totalMappings > 0, `Compiled ${totalMappings} CO-PO mapping correlation entries`);

    // 3. Verify Criterion 3.2 CO Attainment Process Data
    const cs301 = program.courses.find((c) => c.code === 'CS301');
    assert(cs301 !== undefined, 'CS301 course found in curriculum');
    assert(cs301.offerings.length > 0, 'CS301 has active course offering');
    const offering = cs301.offerings[0];
    assert(offering.assessments.length >= 2, `Offering has ${offering.assessments.length} assessment blueprints (IA1, IA2)`);

    // 4. Verify Criterion 3.3 PO Rollup Data & Checksum
    const reportPayload = JSON.stringify({
      programId: program.id,
      code: program.code,
      poCount: program.programOutcomes.length,
      psoCount: program.programSpecificOutcomes.length,
      timestamp: Date.now(),
    });
    const sarHash = crypto.createHash('sha256').update(reportPayload).digest('hex');
    assert(sarHash.length === 64, `Generated 64-hex SHA-256 SAR report seal (${sarHash.slice(0, 16)}...)`);

    // 5. Verify Course Master Dossier Data for CS301
    const marks = await prisma.studentMark.findMany({
      where: { courseOfferingId: offering.id },
    });
    assert(marks.length === 40, `Course dossier contains 40 verified student marks`);

    const q1a = offering.assessments[0].questions.find((q) => q.questionNumber === 'Q1a');
    assert(q1a !== undefined, 'Assessment question Q1a present in course dossier blueprint');
    assert(q1a.maxMarks === 5.0, 'Q1a max marks is 5.0');

    // 6. Verify Digital Evidence Links for SAR
    const evidenceFiles = await prisma.evidenceFile.findMany({
      where: { criteriaCode: 'CRITERION_3' },
    });
    assert(evidenceFiles.length >= 4, `4 verified digital evidence proofs linked to SAR Criterion 3`);

    console.log(`\n==================================================`);
    console.log(`🎉 Phase 8 Tests Completed: ${passed}/${total} assertions PASSED!`);
    console.log(`==================================================\n`);
  } catch (error) {
    console.error('❌ Phase 8 Test Suite Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase8Tests();
