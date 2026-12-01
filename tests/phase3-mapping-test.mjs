import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runPhase3Tests() {
  console.log('🧪 Starting Phase 3 CO-PO Mapping Matrix Verification Tests...\n');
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
    // 1. Fetch CS301 course and COs
    const course = await prisma.course.findFirst({
      where: { code: 'CS301' },
      include: {
        program: {
          include: {
            programOutcomes: true,
            programSpecificOutcomes: true,
          },
        },
        courseOutcomes: true,
      },
    });

    assert(course !== null, 'CS301 course exists in database');
    assert(course.courseOutcomes.length >= 5, `CS301 has Course Outcomes (found: ${course.courseOutcomes.length})`);
    assert(course.program.programOutcomes.length === 12, 'Associated program has 12 NBA Program Outcomes');
    assert(course.program.programSpecificOutcomes.length >= 2, 'Associated program has at least 2 PSOs');

    // 2. Verify CO-PO mappings exist for CS301
    const coIds = course.courseOutcomes.map((co) => co.id);
    const copoMappings = await prisma.coPoMapping.findMany({
      where: { courseOutcomeId: { in: coIds } },
      include: { programOutcome: true, courseOutcome: true },
    });

    assert(copoMappings.length >= 10, `Found ${copoMappings.length} CO-PO mappings for CS301`);
    
    // Check correlation levels are valid (1, 2, or 3)
    const validLevels = copoMappings.every((m) => [1, 2, 3].includes(m.correlationLevel));
    assert(validLevels, 'All CO-PO correlation levels are valid (1, 2, or 3)');

    // 3. Test Mathematical Average Calculation for PO1
    // Filter mappings to PO1
    const po1Mappings = copoMappings.filter((m) => m.programOutcome.code === 'PO1');
    assert(po1Mappings.length > 0, `PO1 has mapped Course Outcomes (count: ${po1Mappings.length})`);

    const sumPo1 = po1Mappings.reduce((acc, m) => acc + m.correlationLevel, 0);
    const expectedAvg = (sumPo1 / po1Mappings.length).toFixed(2);
    assert(parseFloat(expectedAvg) >= 1.0 && parseFloat(expectedAvg) <= 3.0, `PO1 calculated average is ${expectedAvg} (valid on 1-3 scale)`);

    // 4. Test Justification persistence for Level 3 mappings
    const level3Mappings = copoMappings.filter((m) => m.correlationLevel === 3);
    const hasJustifications = level3Mappings.every((m) => m.justification && m.justification.length > 5);
    assert(hasJustifications, 'All Level 3 Substantial mappings have verified NBA audit justifications');

    // 5. Test CO-PSO mappings
    const copsoMappings = await prisma.coPsoMapping.findMany({
      where: { courseOutcomeId: { in: coIds } },
      include: { programSpecificOutcome: true },
    });
    assert(copsoMappings.length >= 5, `Found ${copsoMappings.length} CO-PSO mappings for CS301`);
    const pso1Mappings = copsoMappings.filter((m) => m.programSpecificOutcome.code === 'PSO1');
    assert(pso1Mappings.length > 0, 'PSO1 (Software Systems) has active course outcome correlations');

    // 6. Test Atomic Upsert / Transaction Simulation
    const co1 = course.courseOutcomes[0];
    const po12 = course.program.programOutcomes.find((p) => p.code === 'PO12');
    
    // Upsert a test mapping
    const upserted = await prisma.coPoMapping.upsert({
      where: {
        courseOutcomeId_programOutcomeId: {
          courseOutcomeId: co1.id,
          programOutcomeId: po12.id,
        },
      },
      update: {
        correlationLevel: 2,
        justification: 'Automated test justification statement for lifelong learning.',
      },
      create: {
        courseOutcomeId: co1.id,
        programOutcomeId: po12.id,
        correlationLevel: 2,
        justification: 'Automated test justification statement for lifelong learning.',
      },
    });

    assert(upserted.correlationLevel === 2, 'Atomic upsert successfully saved CO-PO mapping');

    // Clean up test mapping
    await prisma.coPoMapping.delete({
      where: { id: upserted.id },
    });
    const deletedCheck = await prisma.coPoMapping.findUnique({ where: { id: upserted.id } });
    assert(deletedCheck === null, 'Test mapping cleanup verified');

    // 7. Test Cascade Integrity on Course Outcome deletion
    const tempCO = await prisma.courseOutcome.create({
      data: {
        courseId: course.id,
        code: 'CO99_TEST',
        description: 'Temporary outcome for mapping cascade test',
        bloomLevel: 'L2_UNDERSTAND',
      },
    });

    const tempMapping = await prisma.coPoMapping.create({
      data: {
        courseOutcomeId: tempCO.id,
        programOutcomeId: po12.id,
        correlationLevel: 1,
      },
    });

    assert(tempMapping.id.length > 0, 'Created temporary mapping linked to temporary CO');

    await prisma.courseOutcome.delete({ where: { id: tempCO.id } });
    const orphanMapping = await prisma.coPoMapping.findUnique({ where: { id: tempMapping.id } });
    assert(orphanMapping === null, 'Cascade verified: Deleting Course Outcome automatically deletes associated mappings');

    console.log(`\n=============================================`);
    console.log(`Phase 3 Tests Result: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
    console.log(`=============================================\n`);

    if (passed === total) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase3Tests();
