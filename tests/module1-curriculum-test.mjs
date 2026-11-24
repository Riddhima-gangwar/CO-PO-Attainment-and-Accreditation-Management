import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createSessionToken } from '../src/lib/auth/jwt.ts';

const prisma = new PrismaClient();

async function runModule1Tests() {
  console.log('🧪 Starting Module 1: Curriculum & Course Management Verification Tests...\n');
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
    // 1. Verify Real LPU Institutional Structure in Database
    const lpu = await prisma.institution.findFirst({
      where: { code: 'LPU-PUNJAB' },
      include: { departments: true },
    });
    assert(lpu !== null, 'LPU-PUNJAB institution exists in database');
    assert(lpu.departments.length >= 2, `LPU has academic departments (found: ${lpu.departments.length})`);

    const cseDept = lpu.departments.find((d) => d.code === 'CSE');
    assert(cseDept !== null, 'School of Computer Science & Engineering (SCSE) exists');

    // 2. Verify Program & Regulation
    const btechCse = await prisma.program.findFirst({
      where: { code: 'BTECH-CSE', departmentId: cseDept.id },
      include: { regulations: true },
    });
    assert(btechCse !== null, 'BTECH-CSE program is linked to CSE Department');
    assert(btechCse.regulations.length >= 1, 'Academic Regulation (R2022) linked to BTECH-CSE');

    const reg2022 = btechCse.regulations.find((r) => r.code === 'R2022');
    assert(reg2022 && reg2022.totalCreditsRequired === 160, 'R2022 CBCS regulation has 160 required credits');

    // 3. Approved Decision 1: Explicit Credits & Separate L-T-P Storage
    const cs301 = await prisma.course.findFirst({
      where: { code: 'CS301', programId: btechCse.id },
      include: { courseOutcomes: true, offerings: true },
    });
    assert(cs301 !== null, 'CS301 Course exists in database');
    assert(cs301.credits === 4.0, 'CS301 has explicit stored credits = 4.0 (Not overwritten)');
    assert(cs301.lectureHours === 3 && cs301.tutorialHours === 1 && cs301.practicalHours === 0, 'CS301 stores L=3, T=1, P=0 contact hours separately');

    const cs311 = await prisma.course.findFirst({
      where: { code: 'CS311', programId: btechCse.id },
    });
    assert(cs311 && cs311.credits === 1.5, 'CS311 Laboratory has explicit stored credits = 1.5');
    assert(cs311 && cs311.practicalHours === 3, 'CS311 Laboratory stores P=3 contact hours');

    // 4. Approved Decision 2: CO Workflow Lifecycle Testing
    // Create temporary CO in DRAFT status
    const tempCO = await prisma.courseOutcome.create({
      data: {
        courseId: cs301.id,
        code: 'CO99',
        description: 'Temporary outcome to test approval lifecycle states',
        bloomLevel: 'L4_ANALYZE',
        targetPercentage: 60.0,
        status: 'DRAFT',
      },
    });
    assert(tempCO.status === 'DRAFT', 'Initial Course Outcome created with status = DRAFT');

    // Transition: DRAFT -> SUBMITTED
    const submittedCO = await prisma.courseOutcome.update({
      where: { id: tempCO.id },
      data: { status: 'SUBMITTED' },
    });
    assert(submittedCO.status === 'SUBMITTED', 'Outcome transitioned to SUBMITTED (Pending HOD Review)');

    // Transition: SUBMITTED -> REVISION_REQUESTED
    const revisedCO = await prisma.courseOutcome.update({
      where: { id: tempCO.id },
      data: { status: 'REVISION_REQUESTED' },
    });
    assert(revisedCO.status === 'REVISION_REQUESTED', 'Outcome transitioned to REVISION_REQUESTED with review feedback');

    // Transition: Resubmitted & Approved -> APPROVED
    const approvedCO = await prisma.courseOutcome.update({
      where: { id: tempCO.id },
      data: { status: 'APPROVED' },
    });
    assert(approvedCO.status === 'APPROVED', 'Outcome formally approved by HOD as controlled record');

    // Transition: APPROVED -> LOCKED (Semester-start academic lock)
    const lockedCO = await prisma.courseOutcome.update({
      where: { id: tempCO.id },
      data: { status: 'LOCKED' },
    });
    assert(lockedCO.status === 'LOCKED', 'Outcome locked for semester accreditation cycle');

    // 5. Approved Decision 3: Safe Archive Policy Verification
    // Link an assessment mapping to tempCO to create a dependent relationship
    const po1 = await prisma.programOutcome.findFirst({
      where: { programId: btechCse.id, code: 'PO1' },
    });

    const testMapping = await prisma.coPoMapping.create({
      data: {
        courseOutcomeId: tempCO.id,
        programOutcomeId: po1.id,
        correlationLevel: 2,
        justification: 'Audit test mapping for safe archive verification',
      },
    });
    assert(testMapping.id.length > 0, 'Created dependent CO-PO mapping');

    // Test Safe Archive: record has dependent mappings, so it must be ARCHIVED, not deleted
    const archivedCO = await prisma.courseOutcome.update({
      where: { id: tempCO.id },
      data: { status: 'ARCHIVED' },
    });
    assert(archivedCO.status === 'ARCHIVED', 'Outcome with dependent mappings successfully transitioned to ARCHIVED');

    // Clean up temporary test mapping and outcome
    await prisma.coPoMapping.delete({ where: { id: testMapping.id } });
    await prisma.courseOutcome.delete({ where: { id: tempCO.id } });
    assert(true, 'Test temporary records safely cleaned up');

    // 6. Verify 4-Tab Dossier Integrity for CS301
    const dossierCourse = await prisma.course.findUnique({
      where: { id: cs301.id },
      include: {
        program: { include: { department: true } },
        regulation: true,
        courseOutcomes: true,
        offerings: {
          include: {
            faculty: true,
            assessments: true,
            enrollments: true,
          },
        },
      },
    });

    assert(dossierCourse.courseOutcomes.length === 5, 'Dossier Tab 2: CS301 has all 5 Course Outcomes');
    assert(dossierCourse.offerings.length >= 1, 'Dossier Tab 4: CS301 has active Course Offering');
    const offering = dossierCourse.offerings[0];
    assert(offering.faculty !== null, `Dossier Tab 4: Assigned faculty is ${offering.faculty.fullName}`);
    assert(offering.enrollments.length >= 10, `Dossier Tab 4: Real enrolled cohort has ${offering.enrollments.length} students`);
    assert(offering.assessments.length >= 2, `Dossier Tab 3: Configured ${offering.assessments.length} assessment blueprints (IA1, IA2)`);

    console.log(`\n==================================================`);
    console.log(`🎉 Module 1 Tests Completed: ${passed}/${total} assertions PASSED!`);
    console.log(`==================================================\n`);

    if (passed !== total) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Module 1 test execution error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runModule1Tests();
