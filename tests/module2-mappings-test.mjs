import { PrismaClient } from '@prisma/client';
import { hasPermission } from '../src/lib/auth/roles.ts';

const prisma = new PrismaClient();

async function runModule2Tests() {
  console.log('🧪 Starting Module 2: CO-PO & CO-PSO Articulation Matrix Verification...\n');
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
    // 1. Course and Outcome Foundation
    const course = await prisma.course.findFirst({
      where: { code: 'CS301' },
      include: {
        program: {
          include: {
            programOutcomes: true,
            programSpecificOutcomes: true,
            department: true,
          },
        },
        courseOutcomes: true,
      },
    });

    assert(course !== null, 'Course CS301 retrieved from LPU database');
    assert(course.courseOutcomes.length >= 5, `Course CS301 has Course Outcomes (found: ${course.courseOutcomes.length})`);
    assert(course.program.programOutcomes.length === 12, 'Program has exactly 12 NBA Program Outcomes (PO1-PO12)');
    assert(course.program.programSpecificOutcomes.length >= 2, 'Program has at least 2 Program Specific Outcomes (PSOs)');

    // 2. CO-PO & CO-PSO Articulation Mapping Records
    const coIds = course.courseOutcomes.map((co) => co.id);
    const copoMappings = await prisma.coPoMapping.findMany({
      where: { courseOutcomeId: { in: coIds } },
      include: { programOutcome: true, courseOutcome: true },
    });

    assert(copoMappings.length >= 10, `Retrieved ${copoMappings.length} CO-PO mapping correlations`);
    const validLevels = copoMappings.every((m) => [1, 2, 3].includes(m.correlationLevel));
    assert(validLevels, 'All active correlation levels follow standard NBA scale (1, 2, or 3)');

    const copsoMappings = await prisma.coPsoMapping.findMany({
      where: { courseOutcomeId: { in: coIds } },
      include: { programSpecificOutcome: true },
    });
    assert(copsoMappings.length >= 5, `Retrieved ${copsoMappings.length} CO-PSO mapping correlations`);

    // 3. Mathematical Column Average Calculation
    const po1Mappings = copoMappings.filter((m) => m.programOutcome.code === 'PO1');
    assert(po1Mappings.length > 0, `PO1 has active mappings (count: ${po1Mappings.length})`);
    const sumPo1 = po1Mappings.reduce((acc, m) => acc + m.correlationLevel, 0);
    const calculatedAvg = (sumPo1 / po1Mappings.length).toFixed(2);
    assert(parseFloat(calculatedAvg) >= 1.0 && parseFloat(calculatedAvg) <= 3.0, `Calculated PO1 column average is ${calculatedAvg} (valid on 1-3 scale)`);

    // 4. Level 3 Substantial NBA Justification Audit Requirement
    const level3Mappings = copoMappings.filter((m) => m.correlationLevel === 3);
    const hasJustifications = level3Mappings.every((m) => m.justification && m.justification.trim().length > 5);
    assert(hasJustifications, 'Level 3 Substantial correlations have verified NBA audit justifications');

    // 5. Program Articulation Matrix (Table 3.1.2) Rollup Logic
    const programCourses = await prisma.course.findMany({
      where: { programId: course.programId, status: 'ACTIVE' },
      include: {
        courseOutcomes: {
          include: { coPoMappings: true, coPsoMappings: true },
        },
      },
    });

    assert(programCourses.length >= 2, `Found ${programCourses.length} active courses for Program Articulation Rollup`);

    // Verify course-level PO average rollup across the program
    let mappedCoursesCount = 0;
    programCourses.forEach((c) => {
      const hasAnyMapping = c.courseOutcomes.some((co) => co.coPoMappings.length > 0);
      if (hasAnyMapping) mappedCoursesCount++;
    });
    assert(mappedCoursesCount > 0, `Program Articulation Matrix aggregates ${mappedCoursesCount} mapped courses`);

    // 6. Role Authorization Matrix for Mappings
    assert(hasPermission('SUPER_ADMIN', 'VIEW_MAPPINGS') === true, 'SUPER_ADMIN has VIEW_MAPPINGS');
    assert(hasPermission('SUPER_ADMIN', 'EDIT_MAPPINGS') === true, 'SUPER_ADMIN has EDIT_MAPPINGS');
    assert(hasPermission('SUPER_ADMIN', 'APPROVE_MAPPINGS') === true, 'SUPER_ADMIN has APPROVE_MAPPINGS');

    assert(hasPermission('HOD', 'VIEW_MAPPINGS') === true, 'HOD has VIEW_MAPPINGS');
    assert(hasPermission('HOD', 'EDIT_MAPPINGS') === true, 'HOD has EDIT_MAPPINGS');
    assert(hasPermission('HOD', 'APPROVE_MAPPINGS') === true, 'HOD has APPROVE_MAPPINGS');

    assert(hasPermission('FACULTY', 'VIEW_MAPPINGS') === true, 'FACULTY has VIEW_MAPPINGS');
    assert(hasPermission('FACULTY', 'EDIT_MAPPINGS') === true, 'FACULTY has EDIT_MAPPINGS');
    assert(hasPermission('FACULTY', 'APPROVE_MAPPINGS') === false, 'FACULTY cannot self-approve or lock matrices (requires HOD)');

    assert(hasPermission('AUDITOR', 'VIEW_MAPPINGS') === true, 'AUDITOR has read-only VIEW_MAPPINGS');
    assert(hasPermission('AUDITOR', 'EDIT_MAPPINGS') === false, 'AUDITOR is strictly forbidden from mutating mappings');

    // 7. Atomic Upsert & Clean Zero Deletion
    const sampleCO = course.courseOutcomes[0];
    const po12 = course.program.programOutcomes.find((p) => p.code === 'PO12');

    // Create / Upsert mapping with level 2
    const testMapping = await prisma.coPoMapping.upsert({
      where: {
        courseOutcomeId_programOutcomeId: {
          courseOutcomeId: sampleCO.id,
          programOutcomeId: po12.id,
        },
      },
      update: { correlationLevel: 2, justification: 'Module 2 test verification justification' },
      create: {
        courseOutcomeId: sampleCO.id,
        programOutcomeId: po12.id,
        correlationLevel: 2,
        justification: 'Module 2 test verification justification',
      },
    });
    assert(testMapping.correlationLevel === 2, 'Atomic upsert successfully persisted test correlation level');

    // Delete mapping (simulate setting level to 0)
    await prisma.coPoMapping.delete({ where: { id: testMapping.id } });
    const verifyClean = await prisma.coPoMapping.findUnique({ where: { id: testMapping.id } });
    assert(verifyClean === null, 'Level 0 clean deletion removes correlation record without orphan data');

    // 8. Matrix Locking and Audit Log Simulation
    const lockLog = await prisma.auditLog.create({
      data: {
        institutionId: course.program.department.institutionId,
        action: 'LOCK_MAPPING_MATRIX',
        entityType: 'COURSE',
        entityId: course.id,
        details: JSON.stringify({
          courseCode: course.code,
          reason: 'DAC Formal Approval for NBA Accreditation Verification',
        }),
      },
    });
    assert(lockLog.id.length > 0, 'Formally locked matrix creates compliant AuditLog record');

    // Verify retrieval of lock event
    const latestLock = await prisma.auditLog.findFirst({
      where: {
        entityType: 'COURSE',
        entityId: course.id,
        action: { in: ['LOCK_MAPPING_MATRIX', 'UNLOCK_MAPPING_MATRIX'] },
      },
      orderBy: { createdAt: 'desc' },
    });
    assert(latestLock.action === 'LOCK_MAPPING_MATRIX', 'System detects active locked state from audit log');

    // Unlock matrix for future operations
    const unlockLog = await prisma.auditLog.create({
      data: {
        institutionId: course.program.department.institutionId,
        action: 'UNLOCK_MAPPING_MATRIX',
        entityType: 'COURSE',
        entityId: course.id,
        details: JSON.stringify({
          courseCode: course.code,
          reason: 'Test suite unlocked matrix',
        }),
      },
    });
    assert(unlockLog.action === 'UNLOCK_MAPPING_MATRIX', 'Unlock action successfully logged');

    // Clean up test audit logs
    await prisma.auditLog.deleteMany({
      where: { id: { in: [lockLog.id, unlockLog.id] } },
    });

    console.log(`\n=============================================`);
    console.log(`Module 2 Tests Result: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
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

runModule2Tests();
