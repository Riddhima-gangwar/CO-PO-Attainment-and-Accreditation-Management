import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const dbUrl = process.env.DATABASE_URL || '';
if (!dbUrl.includes('ep-sparkling-water-beq3pn58')) {
  console.error('ABORT: DATABASE_URL is not DEV host ep-sparkling-water-beq3pn58');
  process.exit(1);
}

// Deterministic seeded PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INDIAN_NAMES = [
  'Aarav Sharma', 'Ananya Verma', 'Rohan Patel', 'Priya Nair', 'Aditya Singh',
  'Sneha Kulkarni', 'Vikram Reddy', 'Meera Iyer', 'Kabir Das', 'Tanvi Gupta',
  'Arjun Mehta', 'Diya Joshi', 'Siddharth Rao', 'Ishita Chatterjee', 'Karan Malhotra',
  'Neha Kapoor', 'Rahul Deshmukh', 'Pooja Bhatt', 'Varun Bansal', 'Riya Saxena',
  'Nikhil Agarwal', 'Shreya Menon', 'Pranav Mishra', 'Kavya Tiwari', 'Harshvardhan Jain',
  'Aditi Dubey', 'Manish Pandey', 'Nandini Sinha', 'Gaurav Choudhary', 'Swati Hegde',
  'Abhishek Tripathi', 'Sakshi Kulkarni', 'Yashwant Gowda', 'bhavna Rawat', 'Deepak Chauhan',
  'kritika Sengupta', 'Rajat Bhardwaj', 'Pallavi Deshpande', 'Tushar Soni', 'Aishwarya Pillai',
  'Kunal Khanna', 'Simran Kaur', 'Vivek Srivastava', 'Anjali Thakur', 'Mohit Goyal',
  'Sonalika Das', 'Rishabh Verma', 'Payal Choudhury', 'Saurabh Joshi', 'Divya Krishnan',
].map((n) => n.replace(/^[a-z]/, (c) => c.toUpperCase()));

async function main() {
  const rand = mulberry32(20260301);

  const faculty = await prisma.user.findUnique({ where: { email: 'faculty.cse@outcome360.edu' } });
  if (!faculty || !faculty.institutionId || !faculty.departmentId) {
    throw new Error('Seeded faculty.cse@outcome360.edu not found. Run prisma/seed.mjs first.');
  }

  const program = await prisma.program.findFirst({
    where: { departmentId: faculty.departmentId, status: 'ACTIVE' },
  });
  if (!program) {
    throw new Error('No active Program found under CSE department.');
  }

  // 1. Course CS301 + CO1-CO5
  const course = await prisma.course.upsert({
    where: { programId_code: { programId: program.id, code: 'CS301' } },
    update: { status: 'ACTIVE' },
    create: {
      programId: program.id,
      code: 'CS301',
      name: 'Database Management Systems',
      semester: 5,
      credits: 4,
      lectureHours: 3,
      tutorialHours: 1,
      practicalHours: 0,
      type: 'THEORY',
      status: 'ACTIVE',
    },
  });

  const coDefs = [
    { code: 'CO1', bloomLevel: 'UNDERSTAND', description: 'Explain time and space complexity and asymptotic notation of algorithms.' },
    { code: 'CO2', bloomLevel: 'APPLY', description: 'Implement arrays, linked lists, stacks and queues to solve problems.' },
    { code: 'CO3', bloomLevel: 'ANALYZE', description: 'Analyze the performance of sorting and searching algorithms.' },
    { code: 'CO4', bloomLevel: 'APPLY', description: 'Apply trees, heaps and hashing to design efficient data structures.' },
    { code: 'CO5', bloomLevel: 'EVALUATE', description: 'Evaluate graph algorithms (shortest path, spanning tree) for given constraints.' },
  ];

  const coMap = new Map();
  for (const c of coDefs) {
    const co = await prisma.courseOutcome.upsert({
      where: { courseId_code: { courseId: course.id, code: c.code } },
      update: { description: c.description, bloomLevel: c.bloomLevel, targetPercentage: 60.0 },
      create: {
        courseId: course.id,
        code: c.code,
        description: c.description,
        bloomLevel: c.bloomLevel,
        targetPercentage: 60.0,
      },
    });
    coMap.set(c.code, co);
  }

  // 2. CO-PO (PO1-PO12) and CO-PSO (PSO1-PSO2) mappings
  const pos = await prisma.programOutcome.findMany({ where: { programId: program.id } });
  const psos = await prisma.programSpecificOutcome.findMany({ where: { programId: program.id } });

  const poMatrix = {
    CO1: { PO1: 3, PO2: 2, PO3: 1, PO12: 1 },
    CO2: { PO1: 2, PO2: 3, PO3: 3, PO5: 2, PO10: 1 },
    CO3: { PO2: 3, PO3: 2, PO4: 3, PO6: 1, PO8: 1 },
    CO4: { PO1: 2, PO3: 3, PO5: 3, PO7: 1, PO9: 2, PO11: 1 },
    CO5: { PO2: 2, PO4: 3, PO5: 2, PO11: 2, PO12: 3 },
  };

  for (const [coCode, weights] of Object.entries(poMatrix)) {
    const co = coMap.get(coCode);
    for (const po of pos) {
      const level = weights[po.code] ?? 0;
      await prisma.coPoMapping.upsert({
        where: { courseOutcomeId_programOutcomeId: { courseOutcomeId: co.id, programOutcomeId: po.id } },
        update: { correlationLevel: level },
        create: { courseOutcomeId: co.id, programOutcomeId: po.id, correlationLevel: level },
      });
    }
  }

  const psoMatrix = {
    CO1: { PSO1: 2, PSO2: 1 },
    CO2: { PSO1: 3, PSO2: 2 },
    CO3: { PSO1: 3, PSO2: 1 },
    CO4: { PSO1: 2, PSO2: 3 },
    CO5: { PSO1: 2, PSO2: 3 },
  };
  for (const [coCode, weights] of Object.entries(psoMatrix)) {
    const co = coMap.get(coCode);
    for (const pso of psos) {
      const level = weights[pso.code] ?? 0;
      await prisma.coPsoMapping.upsert({
        where: { courseOutcomeId_programSpecificOutcomeId: { courseOutcomeId: co.id, programSpecificOutcomeId: pso.id } },
        update: { correlationLevel: level },
        create: { courseOutcomeId: co.id, programSpecificOutcomeId: pso.id, correlationLevel: level },
      });
    }
  }

  // 3. CourseOffering Sec A, 2026-27
  const offering = await prisma.courseOffering.upsert({
    where: {
      courseId_academicYear_semester_section: {
        courseId: course.id,
        academicYear: '2026-27',
        semester: 5,
        section: 'A',
      },
    },
    update: { facultyId: faculty.id, status: 'ACTIVE' },
    create: {
      courseId: course.id,
      academicYear: '2026-27',
      semester: 5,
      section: 'A',
      facultyId: faculty.id,
      status: 'ACTIVE',
    },
  });

  // 4. 50 Students 22CSE001-22CSE050 + Enrollments
  const students = [];
  for (let i = 0; i < 50; i++) {
    const num = String(i + 1).padStart(3, '0');
    const roll = `22CSE${num}`;
    const st = await prisma.student.upsert({
      where: { institutionId_rollNumber: { institutionId: faculty.institutionId, rollNumber: roll } },
      update: { fullName: INDIAN_NAMES[i], departmentId: faculty.departmentId },
      create: {
        institutionId: faculty.institutionId,
        departmentId: faculty.departmentId,
        rollNumber: roll,
        registerNumber: `12401${num}`,
        fullName: INDIAN_NAMES[i],
        email: `22cse${num}@lpu.in`,
        batch: '2022-2026',
        currentSemester: 5,
        status: 'ACTIVE',
      },
    });
    students.push(st);

    await prisma.enrollment.upsert({
      where: { courseOfferingId_studentId: { courseOfferingId: offering.id, studentId: st.id } },
      update: { status: 'ENROLLED' },
      create: { courseOfferingId: offering.id, studentId: st.id, status: 'ENROLLED' },
    });
  }

  // 5. Assessments: CA-1, CA-2, CA-3 (20), MTE (30), ETE (50)
  const assessmentDefs = [
    { code: 'CA1', name: 'Continuous Assessment 1 (OMR)', type: 'CA', maxMarks: 20, qMarks: 4, omr: true },
    { code: 'CA2', name: 'Continuous Assessment 2', type: 'CA', maxMarks: 20, qMarks: 4, omr: false },
    { code: 'CA3', name: 'Continuous Assessment 3', type: 'CA', maxMarks: 20, qMarks: 4, omr: false },
    { code: 'MTE', name: 'Mid-Term Examination', type: 'MTE', maxMarks: 30, qMarks: 6, omr: false },
    { code: 'ETE', name: 'End-Term Examination', type: 'ETE', maxMarks: 50, qMarks: 10, omr: false },
  ];

  const coOrder = ['CO1', 'CO2', 'CO3', 'CO4', 'CO5'];
  const omrKeys = ['A', 'B', 'C', 'D', 'A'];
  const allQuestions = [];

  for (const aDef of assessmentDefs) {
    const assessment = await prisma.assessment.upsert({
      where: { courseOfferingId_code: { courseOfferingId: offering.id, code: aDef.code } },
      update: { name: aDef.name, type: aDef.type, maxMarks: aDef.maxMarks, status: 'PUBLISHED' },
      create: {
        courseOfferingId: offering.id,
        code: aDef.code,
        name: aDef.name,
        type: aDef.type,
        maxMarks: aDef.maxMarks,
        weightage: 1.0,
        status: 'PUBLISHED',
      },
    });

    for (let qIdx = 0; qIdx < 5; qIdx++) {
      const coCode = coOrder[qIdx];
      const co = coMap.get(coCode);
      const q = await prisma.assessmentQuestion.upsert({
        where: { assessmentId_questionNumber: { assessmentId: assessment.id, questionNumber: `Q${qIdx + 1}` } },
        update: {
          maxMarks: aDef.qMarks,
          courseOutcomeId: co.id,
          bloomLevel: co.bloomLevel,
          correctOption: aDef.omr ? omrKeys[qIdx] : null,
        },
        create: {
          assessmentId: assessment.id,
          questionNumber: `Q${qIdx + 1}`,
          maxMarks: aDef.qMarks,
          courseOutcomeId: co.id,
          bloomLevel: co.bloomLevel,
          correctOption: aDef.omr ? omrKeys[qIdx] : null,
        },
      });
      allQuestions.push({ ...q, assessmentCode: aDef.code, coCode });
    }
  }

  // 6. StudentMarks (50 x 25 = 1250)
  const absentInCa1 = new Set(['22CSE011', '22CSE012', '22CSE013']);
  for (let sIdx = 0; sIdx < students.length; sIdx++) {
    const st = students[sIdx];
    const isStrong = sIdx < 5;
    const isWeak = sIdx >= 45;

    for (const q of allQuestions) {
      if (q.assessmentCode === 'CA1' && absentInCa1.has(st.rollNumber)) {
        await prisma.studentMark.upsert({
          where: { questionId_studentId: { questionId: q.id, studentId: st.id } },
          update: { marksObtained: 0, status: 'ABSENT', courseOfferingId: offering.id },
          create: {
            courseOfferingId: offering.id,
            questionId: q.id,
            studentId: st.id,
            marksObtained: 0,
            status: 'ABSENT',
          },
        });
        continue;
      }

      let ratio;
      if (isStrong) {
        ratio = 0.85 + rand() * 0.13; // 85% - 98%
      } else if (isWeak) {
        ratio = 0.15 + rand() * 0.19; // 15% - 34%
      } else {
        // Mid students: 55% - 82%, but CO3 & CO5 tuned lower so they land below 60% target
        ratio = q.coCode === 'CO3' || q.coCode === 'CO5'
          ? 0.38 + rand() * 0.24
          : 0.62 + rand() * 0.22;
      }

      const marks = Math.min(q.maxMarks, Math.max(0, Math.round(q.maxMarks * ratio * 2) / 2));
      await prisma.studentMark.upsert({
        where: { questionId_studentId: { questionId: q.id, studentId: st.id } },
        update: { marksObtained: marks, status: 'PRESENT', courseOfferingId: offering.id },
        create: {
          courseOfferingId: offering.id,
          questionId: q.id,
          studentId: st.id,
          marksObtained: marks,
          status: 'PRESENT',
        },
      });
    }
  }

  console.log('Demo seed complete for CS301 Sec A (offeringId=' + offering.id + ')');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
