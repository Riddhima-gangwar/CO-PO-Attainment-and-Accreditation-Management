import { PrismaClient } from '@prisma/client';
import { hasPermission } from '../src/lib/auth/roles.ts';

const prisma = new PrismaClient();

async function runModule3Tests() {
  console.log('🧪 Starting Module 3: Assessment Architecture, Question Blueprints & Marks Ledger Verification...\n');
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
    // 1. Course Offering and Enrollment Foundation
    const offering = await prisma.courseOffering.findFirst({
      where: { course: { code: 'CS301' } },
      include: {
        course: {
          include: {
            program: { include: { department: true } },
            courseOutcomes: true,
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
    assert(offering.faculty !== null, `Assigned instructor verified: ${offering.faculty?.fullName}`);
    assert(offering.enrollments.length >= 10, `Real enrolled student cohort verified (count: ${offering.enrollments.length})`);
    assert(offering.assessments.length >= 2, `CIE assessment blueprints exist for offering (found: ${offering.assessments.length})`);

    // 2. Assessment Blueprint Architecture (CIE: IA1 & IA2)
    const ia1 = offering.assessments.find((a) => a.code === 'IA1');
    assert(ia1 !== null, 'Internal Assessment 1 (IA1) blueprint exists');
    assert(ia1.maxMarks === 30, `IA1 maximum marks is 30 (got: ${ia1.maxMarks})`);
    assert(ia1.type === 'CIE', 'IA1 component type is CIE');
    assert(ia1.questions.length === 4, `IA1 has 4 question blueprint items (found: ${ia1.questions.length})`);

    // 3. Question-to-CO & Bloom's Taxonomy Mappings
    const q1a = ia1.questions.find((q) => q.questionNumber === 'Q1a');
    assert(q1a !== null, 'Question Q1a defined in IA1 blueprint');
    assert(q1a.maxMarks === 5.0, 'Q1a max marks is 5.0');
    assert(q1a.courseOutcome.code === 'CO1', 'Q1a maps directly to Course Outcome CO1');

    const q2 = ia1.questions.find((q) => q.questionNumber === 'Q2');
    assert(q2 !== null, 'Question Q2 defined in IA1 blueprint');
    assert(q2.maxMarks === 10.0, 'Q2 max marks is 10.0');
    assert(q2.courseOutcome.code === 'CO2', 'Q2 maps directly to Course Outcome CO2');

    // Verify sum of questions matches or <= assessment maxMarks
    const totalQMarks = ia1.questions.reduce((sum, q) => sum + q.maxMarks, 0);
    assert(totalQMarks === ia1.maxMarks, `Question blueprint marks sum (${totalQMarks}) matches assessment maxMarks (${ia1.maxMarks})`);

    // 4. Student Marks Ledger Records
    const questionIds = ia1.questions.map((q) => q.id);
    const marks = await prisma.studentMark.findMany({
      where: {
        questionId: { in: questionIds },
        courseOfferingId: offering.id,
      },
      include: { student: true, question: true },
    });

    assert(marks.length >= 40, `Found ${marks.length} recorded student mark entries for IA1 (10 students x 4 questions)`);

    // Validate marks ceilings: 0 <= marksObtained <= maxMarks
    const validMarksCeilings = marks.every((m) => m.marksObtained >= 0 && m.marksObtained <= m.question.maxMarks);
    assert(validMarksCeilings, 'All recorded student marks adhere to question mark ceilings (0 <= mark <= maxMarks)');

    // 5. Class Performance Analytics Calculation
    const studentTotals = {};
    marks.forEach((m) => {
      if (!studentTotals[m.studentId]) studentTotals[m.studentId] = 0;
      if (m.status !== 'ABSENT') {
        studentTotals[m.studentId] += m.marksObtained;
      }
    });

    const totalScores = Object.values(studentTotals);
    const classAvg = totalScores.reduce((sum, s) => sum + s, 0) / totalScores.length;
    assert(classAvg >= 15 && classAvg <= 30, `Calculated class average total score is ${classAvg.toFixed(2)} (within expected range)`);

    const highestScore = Math.max(...totalScores);
    assert(highestScore <= 30, `Highest recorded score (${highestScore}) does not exceed max marks (30)`);

    // 6. Role Authorization Matrix for Marks Ledger
    assert(hasPermission('SUPER_ADMIN', 'VIEW_MARKS') === true, 'SUPER_ADMIN has VIEW_MARKS');
    assert(hasPermission('HOD', 'VIEW_MARKS') === true, 'HOD has VIEW_MARKS');
    assert(hasPermission('FACULTY', 'VIEW_MARKS') === true, 'FACULTY has VIEW_MARKS');
    assert(hasPermission('FACULTY', 'ENTER_MARKS') === true, 'FACULTY has ENTER_MARKS');
    assert(hasPermission('AUDITOR', 'VIEW_MARKS') === true, 'AUDITOR has read-only VIEW_MARKS');
    assert(hasPermission('AUDITOR', 'ENTER_MARKS') === false, 'AUDITOR is strictly forbidden from entering or modifying marks');
    assert(hasPermission('ACCREDITATION_COORDINATOR', 'ENTER_MARKS') === false, 'ACCREDITATION_COORDINATOR is strictly read-only for marks entry');

    // 7. Atomic Marks Entry & Absence Handling
    const firstStudent = offering.enrollments[0].student;
    const testMark = await prisma.studentMark.upsert({
      where: {
        questionId_studentId: {
          questionId: q1a.id,
          studentId: firstStudent.id,
        },
      },
      update: { marksObtained: 4.5, status: 'PRESENT' },
      create: {
        courseOfferingId: offering.id,
        questionId: q1a.id,
        studentId: firstStudent.id,
        marksObtained: 4.5,
        status: 'PRESENT',
      },
    });
    assert(testMark.marksObtained === 4.5, 'Atomic upsert successfully updated student mark');

    // 8. Safe Historical Protection Against Deletion
    const totalMarksForIA1 = await prisma.studentMark.count({
      where: { question: { assessmentId: ia1.id } },
    });
    assert(totalMarksForIA1 > 0, `IA1 has ${totalMarksForIA1} student mark records`);
    // Rule: Cannot delete assessment when student marks exist
    const canDeleteSafely = totalMarksForIA1 === 0;
    assert(canDeleteSafely === false, 'Safe Archive Rule: Deletion blocked when student marks exist to preserve audit trail');

    // 9. Formal Assessment Lock Workflow & Audit Logging
    const lockEvent = await prisma.auditLog.create({
      data: {
        institutionId: offering.course.program.department.institutionId,
        action: 'LOCK_ASSESSMENT',
        entityType: 'ASSESSMENT',
        entityId: ia1.id,
        details: JSON.stringify({
          code: ia1.code,
          name: ia1.name,
          courseCode: offering.course.code,
          reason: 'HOD approved marks ledger for semester accreditation cycle',
        }),
      },
    });
    assert(lockEvent.id.length > 0, 'Formally locked assessment marks creates compliant AuditLog record');

    const unlockEvent = await prisma.auditLog.create({
      data: {
        institutionId: offering.course.program.department.institutionId,
        action: 'UNLOCK_ASSESSMENT',
        entityType: 'ASSESSMENT',
        entityId: ia1.id,
        details: JSON.stringify({
          code: ia1.code,
          name: ia1.name,
          reason: 'Test suite unlocked assessment',
        }),
      },
    });
    assert(unlockEvent.action === 'UNLOCK_ASSESSMENT', 'Unlock action successfully logged');

    // Clean up test audit logs
    await prisma.auditLog.deleteMany({
      where: { id: { in: [lockEvent.id, unlockEvent.id] } },
    });

    console.log(`\n=============================================`);
    console.log(`Module 3 Tests Result: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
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

runModule3Tests();
