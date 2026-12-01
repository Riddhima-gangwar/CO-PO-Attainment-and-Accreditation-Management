import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runPhase2Tests() {
  console.log('🧪 Starting Phase 2 Academic Governance & Outcome Verification Tests...\n');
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
    // Test 1: Verify Programs exist
    const programs = await prisma.program.findMany({
      include: { department: true, regulations: true, courses: true },
    });
    assert(programs.length >= 2, `Programs exist in database (found: ${programs.length})`);
    
    const btechCse = programs.find((p) => p.code === 'BTECH-CSE');
    assert(btechCse && btechCse.department.code === 'CSE', 'BTECH-CSE program is correctly mapped to CSE Department');

    // Test 2: Academic Regulations
    const regulations = await prisma.academicRegulation.findMany();
    assert(regulations.length >= 1, `Academic Regulations seeded (found: ${regulations.length})`);
    assert(regulations.some((r) => r.code === 'R2022' && r.totalCreditsRequired === 160), 'R2022 regulation has 160 required credits');

    // Test 3: Program Outcomes (PO1 to PO12)
    const pos = await prisma.programOutcome.findMany({
      where: { programId: btechCse.id },
      orderBy: { code: 'asc' },
    });
    assert(pos.length === 12, `All 12 NBA Program Outcomes present for BTECH-CSE (found: ${pos.length})`);
    const po1 = pos.find((p) => p.code === 'PO1');
    const po12 = pos.find((p) => p.code === 'PO12');
    assert(po1 && po1.title.includes('Engineering Knowledge'), 'PO1 has standard NBA title "Engineering Knowledge"');
    assert(po12 && po12.title.includes('Life-long Learning'), 'PO12 has standard NBA title "Life-long Learning"');

    // Test 4: Program Specific Outcomes (PSOs)
    const psos = await prisma.programSpecificOutcome.findMany({
      where: { programId: btechCse.id },
    });
    assert(psos.length === 2, `BTECH-CSE has 2 Program Specific Outcomes (PSOs)`);

    // Test 5: Courses seeded
    const courses = await prisma.course.findMany({
      where: { programId: btechCse.id },
      include: { courseOutcomes: true },
    });
    assert(courses.length >= 6, `Core engineering courses seeded (found: ${courses.length})`);
    
    const cs301 = courses.find((c) => c.code === 'CS301');
    assert(cs301 && cs301.credits === 4.0 && cs301.semester === 3, 'CS301 is Semester 3 with 4.0 credits');

    // Test 6: Course Outcomes for CS301
    assert(cs301.courseOutcomes.length === 5, `CS301 has 5 Course Outcomes (CO1 to CO5)`);
    const co1 = cs301.courseOutcomes.find((co) => co.code === 'CO1');
    assert(co1 && co1.bloomLevel === 'L4_ANALYZE', `CO1 has Bloom's Taxonomy Level L4_ANALYZE`);
    const co5 = cs301.courseOutcomes.find((co) => co.code === 'CO5');
    assert(co5 && co5.bloomLevel === 'L6_CREATE', `CO5 has Bloom's Taxonomy Level L6_CREATE`);

    // Test 7: CO-PO Mapping Matrix
    const copoMappings = await prisma.coPoMapping.findMany({
      include: { courseOutcome: true, programOutcome: true },
    });
    assert(copoMappings.length >= 10, `CO-PO Mapping matrix records exist (found: ${copoMappings.length})`);
    const strongMapping = copoMappings.find((m) => m.correlationLevel === 3);
    assert(strongMapping && strongMapping.justification.length > 10, 'Strong correlation (Level 3) includes NBA audit justification');

    // Test 8: CO-PSO Mapping
    const copsoMappings = await prisma.coPsoMapping.findMany();
    assert(copsoMappings.length >= 5, `CO-PSO Mapping records exist (found: ${copsoMappings.length})`);

    // Test 9: Relational Integrity & Cascade rules
    const testCourse = await prisma.course.create({
      data: {
        programId: btechCse.id,
        code: 'TEST-CS999',
        name: 'Test Temporary Course for Cascade Check',
        semester: 8,
        credits: 3.0,
      },
    });
    const testCO = await prisma.courseOutcome.create({
      data: {
        courseId: testCourse.id,
        code: 'CO1',
        description: 'Test outcome for cascade delete',
        bloomLevel: 'L2_UNDERSTAND',
      },
    });
    assert(testCO.id.length > 0, 'Created temporary course and child outcome');

    await prisma.course.delete({ where: { id: testCourse.id } });
    const orphanCO = await prisma.courseOutcome.findUnique({ where: { id: testCO.id } });
    assert(orphanCO === null, 'Cascade delete verified: deleting Course automatically cleans child CourseOutcomes');

    console.log(`\n=============================================`);
    console.log(`Phase 2 Tests Result: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
    console.log(`=============================================\n`);

    if (passed === total) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase2Tests();
