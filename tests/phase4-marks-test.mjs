import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runPhase4Tests() {
  console.log('🧪 Starting Phase 4 Assessments & Marks Ledger Verification Tests...\n');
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
    // 1. Verify Course Offering
    const offering = await prisma.courseOffering.findFirst({
      where: {
        academicYear: '2024-2025',
        section: 'A',
      },
      include: {
        course: true,
        enrollments: { include: { student: true } },
        assessments: { include: { questions: { include: { courseOutcome: true } } } },
      },
    });

    assert(offering !== null, 'Course Offering exists for AY 2024-2025, Section A');
    assert(offering.course.code === 'CS301', 'Offering is for course CS301 - Data Structures');

    // 2. Verify Enrolled Students
    assert(offering.enrollments.length === 10, `Found 10 enrolled engineering candidates (found: ${offering.enrollments.length})`);
    const student1 = offering.enrollments.find((e) => e.student.rollNumber === '22CSE001');
    assert(student1 && student1.student.fullName === 'Aarav Sharma', 'Student 22CSE001 (Aarav Sharma) properly enrolled');

    // 3. Verify Assessments (IA1, IA2)
    assert(offering.assessments.length >= 2, `Assessments configured for offering (found: ${offering.assessments.length})`);
    const ia1 = offering.assessments.find((a) => a.code === 'IA1');
    assert(ia1 && ia1.maxMarks === 30, 'Internal Assessment 1 (IA1) has Max Marks 30');
    assert(ia1.type === 'CIE', 'IA1 has assessment type CIE');

    // 4. Verify Question-to-CO Blueprint for IA1
    assert(ia1.questions.length === 4, `IA1 has 4 itemized questions (found: ${ia1.questions.length})`);
    const q1a = ia1.questions.find((q) => q.questionNumber === 'Q1a');
    assert(q1a && q1a.maxMarks === 5.0 && q1a.courseOutcome.code === 'CO1', 'Q1a is 5.0 marks mapped to CO1');
    const q2 = ia1.questions.find((q) => q.questionNumber === 'Q2');
    assert(q2 && q2.maxMarks === 10.0 && q2.courseOutcome.code === 'CO2', 'Q2 is 10.0 marks mapped to CO2');

    // Question sum ceiling
    const sumMarks = ia1.questions.reduce((acc, q) => acc + q.maxMarks, 0);
    assert(sumMarks === ia1.maxMarks, `Question marks sum (${sumMarks}) matches assessment maxMarks (${ia1.maxMarks})`);

    // 5. Verify Student Marks Ledger
    const questionIds = ia1.questions.map((q) => q.id);
    const marks = await prisma.studentMark.findMany({
      where: {
        questionId: { in: questionIds },
        courseOfferingId: offering.id,
      },
      include: { question: true, student: true },
    });

    assert(marks.length === 40, `Found 40 atomic marks records (10 students * 4 questions = 40)`);

    // Verify marks boundary ceiling
    const validScores = marks.every((m) => m.marksObtained >= 0 && m.marksObtained <= m.question.maxMarks);
    assert(validScores, 'All scored marks are strictly within [0, Max Marks] boundary');

    // 6. Test Mark Mutation & Score Recalculation
    const sampleMark = marks[0];
    const originalScore = sampleMark.marksObtained;
    const testScore = Math.min(originalScore + 0.5, sampleMark.question.maxMarks);

    await prisma.studentMark.update({
      where: { id: sampleMark.id },
      data: { marksObtained: testScore },
    });

    const updated = await prisma.studentMark.findUnique({ where: { id: sampleMark.id } });
    assert(updated.marksObtained === testScore, 'Mark mutation committed to database successfully');

    // Restore
    await prisma.studentMark.update({
      where: { id: sampleMark.id },
      data: { marksObtained: originalScore },
    });

    // 7. Verify Attendance Status Toggle
    await prisma.studentMark.update({
      where: { id: sampleMark.id },
      data: { status: 'ABSENT', marksObtained: 0 },
    });

    const absentCheck = await prisma.studentMark.findUnique({ where: { id: sampleMark.id } });
    assert(absentCheck.status === 'ABSENT' && absentCheck.marksObtained === 0, 'Absent student properly flagged with 0 marks');

    // Restore
    await prisma.studentMark.update({
      where: { id: sampleMark.id },
      data: { status: 'PRESENT', marksObtained: originalScore },
    });

    console.log(`\n=============================================`);
    console.log(`Phase 4 Tests Result: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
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

runPhase4Tests();
