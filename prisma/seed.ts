import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PO_TITLES = [
  'Engineering Knowledge',
  'Problem Analysis',
  'Design & Development of Solutions',
  'Conduct Investigations of Complex Problems',
  'Modern Tool Usage',
  'The Engineer and Society',
  'Environment and Sustainability',
  'Ethics',
  'Individual and Team Work',
  'Communication',
  'Project Management and Finance',
  'Life-long Learning',
];

const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Rohan', 'Sneha', 'Kabir', 'Ishita', 'Vikram', 'Priya', 'Aditya', 'Meera',
  'Siddharth', 'Neha', 'Arjun', 'Kavya', 'Rahul', 'Divya', 'Karan', 'Pooja', 'Nikhil', 'Riya',
  'Varun', 'Shreya', 'Harsh', 'Tanvi', 'Yash',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Kulkarni', 'Patel', 'Mehta', 'Nair', 'Singh', 'Gupta', 'Reddy', 'Joshi',
];

async function main() {
  console.log('Seeding Outcome360 idempotent demo dataset...');

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Institution
  const institution = await prisma.institution.upsert({
    where: { code: 'LPU' },
    update: { name: 'Lovely Professional University', status: 'ACTIVE' },
    create: {
      code: 'LPU',
      name: 'Lovely Professional University',
      legalName: 'Lovely Professional University, Phagwara',
      type: 'UNIVERSITY',
      address: 'Jalandhar - Delhi G.T. Road, Phagwara, Punjab',
      contactEmail: 'registrar@lpu.co.in',
      status: 'ACTIVE',
    },
  });

  // 2. Department
  const department = await prisma.department.upsert({
    where: { institutionId_code: { institutionId: institution.id, code: 'CSE' } },
    update: { name: 'Computer Science & Engineering', status: 'ACTIVE' },
    create: {
      institutionId: institution.id,
      code: 'CSE',
      name: 'Computer Science & Engineering',
      status: 'ACTIVE',
    },
  });

  // 3. Users (HOD & Faculty)
  const hodUser = await prisma.user.upsert({
    where: { email: 'hod.cse@outcome360.edu' },
    update: {
      fullName: 'Dr. Sarah Jenkins',
      role: 'HOD',
      departmentId: department.id,
      institutionId: institution.id,
      status: 'ACTIVE',
    },
    create: {
      email: 'hod.cse@outcome360.edu',
      passwordHash,
      fullName: 'Dr. Sarah Jenkins',
      role: 'HOD',
      departmentId: department.id,
      institutionId: institution.id,
      status: 'ACTIVE',
    },
  });

  const facultyUser = await prisma.user.upsert({
    where: { email: 'faculty.cse@outcome360.edu' },
    update: {
      fullName: 'Prof. David Chen',
      role: 'FACULTY',
      departmentId: department.id,
      institutionId: institution.id,
      status: 'ACTIVE',
    },
    create: {
      email: 'faculty.cse@outcome360.edu',
      passwordHash,
      fullName: 'Prof. David Chen',
      role: 'FACULTY',
      departmentId: department.id,
      institutionId: institution.id,
      status: 'ACTIVE',
    },
  });

  // 4. Program
  const program = await prisma.program.upsert({
    where: { departmentId_code: { departmentId: department.id, code: 'BTECH-CSE' } },
    update: { name: 'B.Tech Computer Science & Engineering', status: 'ACTIVE' },
    create: {
      departmentId: department.id,
      code: 'BTECH-CSE',
      name: 'B.Tech Computer Science & Engineering',
      degree: 'B.Tech',
      durationYears: 4,
      totalSemesters: 8,
      status: 'ACTIVE',
    },
  });

  // 5. PO1-PO12 & PSO1-PSO2
  const pos = [];
  for (let i = 0; i < 12; i++) {
    const code = `PO${i + 1}`;
    const po = await prisma.programOutcome.upsert({
      where: { programId_code: { programId: program.id, code } },
      update: { title: PO_TITLES[i], status: 'ACTIVE' },
      create: {
        programId: program.id,
        code,
        title: PO_TITLES[i],
        description: `NBA Graduate Attribute ${code}: ${PO_TITLES[i]}`,
        targetScore: 2.0,
        status: 'ACTIVE',
      },
    });
    pos.push(po);
  }

  const psos = [];
  for (const [idx, title] of [
    'Software Systems & Algorithmic Design',
    'AI, Cloud & Distributed Engineering',
  ].entries()) {
    const code = `PSO${idx + 1}`;
    const pso = await prisma.programSpecificOutcome.upsert({
      where: { programId_code: { programId: program.id, code } },
      update: { title, status: 'ACTIVE' },
      create: {
        programId: program.id,
        code,
        title,
        description: `Program Specific Outcome ${code}: ${title}`,
        targetScore: 2.0,
        status: 'ACTIVE',
      },
    });
    psos.push(pso);
  }

  // 6. 50 Distinct Students (22CSE001 .. 22CSE050)
  const students = [];
  for (let i = 1; i <= 50; i++) {
    const rollNumber = `22CSE${String(i).padStart(3, '0')}`;
    const fullName = `${FIRST_NAMES[(i - 1) % FIRST_NAMES.length]} ${LAST_NAMES[(i - 1) % LAST_NAMES.length]}`;
    const student = await prisma.student.upsert({
      where: { institutionId_rollNumber: { institutionId: institution.id, rollNumber } },
      update: { fullName, departmentId: department.id, status: 'ACTIVE' },
      create: {
        institutionId: institution.id,
        departmentId: department.id,
        rollNumber,
        registerNumber: rollNumber,
        fullName,
        email: `${rollNumber.toLowerCase()}@lpu.in`,
        batch: '2022-2026',
        currentSemester: 3,
        status: 'ACTIVE',
      },
    });
    students.push(student);
  }

  // 7. Courses + CO1-CO5 + CO-PO/PSO Mappings
  const courseDefs = [
    { code: 'CS301', name: 'Data Structures & Algorithms', semester: 3, credits: 4, sections: ['A', 'B'] },
    { code: 'CS302', name: 'Database Management Systems', semester: 3, credits: 4, sections: ['A'] },
    { code: 'CS303', name: 'Operating Systems', semester: 4, credits: 4, sections: ['A'] },
    { code: 'CS304', name: 'Computer Networks', semester: 4, credits: 3, sections: ['A'] },
  ];

  const bloomLevels = [
    'L2_UNDERSTAND',
    'L3_APPLY',
    'L4_ANALYZE',
    'L5_EVALUATE',
    'L6_CREATE',
  ];

  for (const cDef of courseDefs) {
    const course = await prisma.course.upsert({
      where: { programId_code: { programId: program.id, code: cDef.code } },
      update: { name: cDef.name, semester: cDef.semester, credits: cDef.credits, status: 'ACTIVE' },
      create: {
        programId: program.id,
        code: cDef.code,
        name: cDef.name,
        semester: cDef.semester,
        credits: cDef.credits,
        lectureHours: 3,
        tutorialHours: 1,
        practicalHours: 0,
        type: 'THEORY',
        status: 'ACTIVE',
      },
    });

    const cos = [];
    for (let i = 1; i <= 5; i++) {
      const coCode = `CO${i}`;
      const co = await prisma.courseOutcome.upsert({
        where: { courseId_code: { courseId: course.id, code: coCode } },
        update: { bloomLevel: bloomLevels[i - 1], status: 'ACTIVE' },
        create: {
          courseId: course.id,
          code: coCode,
          description: `Students will be able to demonstrate ${cDef.name} competency for ${coCode}.`,
          bloomLevel: bloomLevels[i - 1],
          targetPercentage: 60.0,
          status: 'ACTIVE',
        },
      });
      cos.push(co);

      // Map to PO1, PO2, PO3, PO5 & PSO1, PSO2
      for (const poIdx of [0, 1, 2, 4]) {
        await prisma.coPoMapping.upsert({
          where: {
            courseOutcomeId_programOutcomeId: {
              courseOutcomeId: co.id,
              programOutcomeId: pos[poIdx].id,
            },
          },
          update: { correlationLevel: i >= 3 ? 3 : 2 },
          create: {
            courseOutcomeId: co.id,
            programOutcomeId: pos[poIdx].id,
            correlationLevel: i >= 3 ? 3 : 2,
          },
        });
      }

      for (const pso of psos) {
        await prisma.coPsoMapping.upsert({
          where: {
            courseOutcomeId_programSpecificOutcomeId: {
              courseOutcomeId: co.id,
              programSpecificOutcomeId: pso.id,
            },
          },
          update: { correlationLevel: 2 },
          create: {
            courseOutcomeId: co.id,
            programSpecificOutcomeId: pso.id,
            correlationLevel: 2,
          },
        });
      }
    }

    // 8. Sections + Enroll ALL 50 Students in EVERY Section
    for (const sec of cDef.sections) {
      const offering = await prisma.courseOffering.upsert({
        where: {
          courseId_academicYear_semester_section: {
            courseId: course.id,
            academicYear: '2024-2025',
            semester: cDef.semester,
            section: sec,
          },
        },
        update: { facultyId: facultyUser.id, status: 'ACTIVE' },
        create: {
          courseId: course.id,
          academicYear: '2024-2025',
          semester: cDef.semester,
          section: sec,
          facultyId: facultyUser.id,
          status: 'ACTIVE',
        },
      });

      for (const st of students) {
        await prisma.enrollment.upsert({
          where: {
            courseOfferingId_studentId: {
              courseOfferingId: offering.id,
              studentId: st.id,
            },
          },
          update: { status: 'ENROLLED' },
          create: {
            courseOfferingId: offering.id,
            studentId: st.id,
            status: 'ENROLLED',
          },
        });
      }

      // 9. LPU Assessments (CA-1, CA-2, CA-3, MTE, ETE) + StudentMarks
      const assessmentDefs = [
        { code: 'CA1', name: 'Continuous Assessment 1 (CA-1)', type: 'CA1', maxMarks: 30, weightage: 10 },
        { code: 'CA2', name: 'Continuous Assessment 2 (CA-2)', type: 'CA2', maxMarks: 30, weightage: 10 },
        { code: 'CA3', name: 'Continuous Assessment 3 (CA-3)', type: 'CA3', maxMarks: 30, weightage: 10 },
        { code: 'MTE', name: 'Mid-Term Exam (MTE)', type: 'MTE', maxMarks: 50, weightage: 20 },
        { code: 'ETE', name: 'End-Term Exam (ETE)', type: 'ETE', maxMarks: 100, weightage: 50 },
      ];

      for (const aDef of assessmentDefs) {
        const assessment = await prisma.assessment.upsert({
          where: {
            courseOfferingId_code: {
              courseOfferingId: offering.id,
              code: aDef.code,
            },
          },
          update: { name: aDef.name, type: aDef.type, maxMarks: aDef.maxMarks, weightage: aDef.weightage },
          create: {
            courseOfferingId: offering.id,
            code: aDef.code,
            name: aDef.name,
            type: aDef.type,
            maxMarks: aDef.maxMarks,
            weightage: aDef.weightage,
            status: 'PUBLISHED',
          },
        });

        // 2 questions per assessment mapped to COs
        const q1Marks = aDef.maxMarks / 2;
        const q2Marks = aDef.maxMarks / 2;
        const q1 = await prisma.assessmentQuestion.upsert({
          where: { assessmentId_questionNumber: { assessmentId: assessment.id, questionNumber: 'Q1' } },
          update: { maxMarks: q1Marks, courseOutcomeId: cos[0].id },
          create: {
            assessmentId: assessment.id,
            questionNumber: 'Q1',
            maxMarks: q1Marks,
            courseOutcomeId: cos[0].id,
            bloomLevel: cos[0].bloomLevel,
            description: `${cDef.code} ${aDef.code} Core Concepts`,
          },
        });

        const q2 = await prisma.assessmentQuestion.upsert({
          where: { assessmentId_questionNumber: { assessmentId: assessment.id, questionNumber: 'Q2' } },
          update: { maxMarks: q2Marks, courseOutcomeId: cos[1].id },
          create: {
            assessmentId: assessment.id,
            questionNumber: 'Q2',
            maxMarks: q2Marks,
            courseOutcomeId: cos[1].id,
            bloomLevel: cos[1].bloomLevel,
            description: `${cDef.code} ${aDef.code} Problem Solving`,
          },
        });

        // Seed marks for all 50 students on CS301-A & CS301-B (and CA1 on others)
        if (cDef.code === 'CS301' || aDef.code === 'CA1') {
          for (let sIdx = 0; sIdx < students.length; sIdx++) {
            const st = students[sIdx];
            const ratio = sIdx % 10 === 9 ? 0.45 : 0.72 + ((sIdx % 5) * 0.05);
            for (const q of [q1, q2]) {
              const scored = Math.round(q.maxMarks * Math.min(1, ratio) * 2) / 2;
              await prisma.studentMark.upsert({
                where: { questionId_studentId: { questionId: q.id, studentId: st.id } },
                update: { marksObtained: scored, status: 'PRESENT' },
                create: {
                  courseOfferingId: offering.id,
                  questionId: q.id,
                  studentId: st.id,
                  marksObtained: scored,
                  status: 'PRESENT',
                },
              });
            }
          }
        }
      }

      // 10. AttainmentRun snapshot
      const existingRun = await prisma.attainmentRun.findFirst({
        where: { courseOfferingId: offering.id },
      });
      if (!existingRun) {
        const coResults = cos.map((co, idx) => ({
          coId: co.id,
          coCode: co.code,
          assessedStudents: 50,
          directPercent: idx === 3 ? 72.0 : 84.0,
          directAttainment: idx === 3 ? 2.16 : 2.52,
          indirectAttainment: 2.6,
          finalAttainment: idx === 3 ? 2.25 : 2.54,
          attainmentLevel: 3,
          cieAttainmentPercent: 82.0,
          seeAttainmentPercent: 85.0,
        }));
        await prisma.attainmentRun.create({
          data: {
            courseOfferingId: offering.id,
            academicYear: '2024-2025',
            resultsPayload: JSON.stringify({ coResults }),
            directWeightage: 0.8,
            indirectWeightage: 0.2,
            overallScore: 2.48,
            status: 'PREVIEW',
          },
        });
      }
    }
  }

  // 11. AuditLog entry
  await prisma.auditLog.create({
    data: {
      institutionId: institution.id,
      userId: hodUser.id,
      action: 'SEED_DEMO_DATA',
      entityType: 'DEPARTMENT',
      entityId: department.id,
      details: JSON.stringify({ courses: courseDefs.length, studentsPerSection: 50 }),
    },
  });

  console.log('Idempotent seed completed: 4 courses, 5 sections, 50 students per section.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
