import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial Phase 1 data...');

  const passwordHash = await bcrypt.hash('Admin@123', 10);
  const facultyPasswordHash = await bcrypt.hash('Faculty@123', 10);
  const hodPasswordHash = await bcrypt.hash('Hod@123', 10);
  const coordPasswordHash = await bcrypt.hash('Coord@123', 10);
  const auditorPasswordHash = await bcrypt.hash('Auditor@123', 10);

  // 1. Create Default Institution (Lovely Professional University)
  let institution = await prisma.institution.findFirst({
    where: {
      OR: [{ code: 'LPU-PUNJAB' }, { code: 'AIT-ENG' }],
    },
  });

  if (institution) {
    institution = await prisma.institution.update({
      where: { id: institution.id },
      data: {
        name: 'Lovely Professional University',
        code: 'LPU-PUNJAB',
        legalName: 'Lovely Professional University',
        type: 'UNIVERSITY',
        address: 'Jalandhar - Delhi, G.T. Road, Phagwara, Punjab 144411',
        contactEmail: 'accreditation@lpu.co.in',
        contactPhone: '+91 1824 517000',
        website: 'https://www.lpu.in',
        status: 'ACTIVE',
      },
    });
  } else {
    institution = await prisma.institution.create({
      data: {
        name: 'Lovely Professional University',
        code: 'LPU-PUNJAB',
        legalName: 'Lovely Professional University',
        type: 'UNIVERSITY',
        address: 'Jalandhar - Delhi, G.T. Road, Phagwara, Punjab 144411',
        contactEmail: 'accreditation@lpu.co.in',
        contactPhone: '+91 1824 517000',
        website: 'https://www.lpu.in',
        status: 'ACTIVE',
      },
    });
  }

  // 2. Create Departments
  const deptCSE = await prisma.department.upsert({
    where: {
      institutionId_code: {
        institutionId: institution.id,
        code: 'CSE',
      },
    },
    update: {
      name: 'School of Computer Science & Engineering',
      description: 'School of Computer Science & Engineering (SCSE) at Lovely Professional University offering NBA Tier-I B.Tech and M.Tech programs.',
    },
    create: {
      name: 'School of Computer Science & Engineering',
      code: 'CSE',
      description: 'School of Computer Science & Engineering (SCSE) at Lovely Professional University offering NBA Tier-I B.Tech and M.Tech programs.',
      status: 'ACTIVE',
      institutionId: institution.id,
    },
  });

  const deptECE = await prisma.department.upsert({
    where: {
      institutionId_code: {
        institutionId: institution.id,
        code: 'ECE',
      },
    },
    update: {
      name: 'School of Electronics & Electrical Engineering',
      description: 'School of Electronics & Electrical Engineering (SEEE) at Lovely Professional University.',
    },
    create: {
      name: 'School of Electronics & Electrical Engineering',
      code: 'ECE',
      description: 'School of Electronics & Electrical Engineering (SEEE) at Lovely Professional University.',
      status: 'ACTIVE',
      institutionId: institution.id,
    },
  });

  // 3. Create Super Admin User
  await prisma.user.upsert({
    where: { email: 'admin@outcome360.edu' },
    update: {},
    create: {
      email: 'admin@outcome360.edu',
      passwordHash,
      fullName: 'Dr. Arthur Mitchell',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      institutionId: institution.id,
    },
  });

  // 4. Create HOD (CSE)
  await prisma.user.upsert({
    where: { email: 'hod.cse@outcome360.edu' },
    update: {},
    create: {
      email: 'hod.cse@outcome360.edu',
      passwordHash: hodPasswordHash,
      fullName: 'Dr. Sarah Jenkins',
      role: 'HOD',
      status: 'ACTIVE',
      institutionId: institution.id,
      departmentId: deptCSE.id,
    },
  });

  // 5. Create Faculty (CSE)
  await prisma.user.upsert({
    where: { email: 'faculty.cse@outcome360.edu' },
    update: {},
    create: {
      email: 'faculty.cse@outcome360.edu',
      passwordHash: facultyPasswordHash,
      fullName: 'Prof. David Chen',
      role: 'FACULTY',
      status: 'ACTIVE',
      institutionId: institution.id,
      departmentId: deptCSE.id,
    },
  });

  // 6. Create Accreditation Coordinator
  await prisma.user.upsert({
    where: { email: 'coordinator.obe@outcome360.edu' },
    update: {
      role: 'ACCREDITATION_COORDINATOR',
      fullName: 'Dr. Rajiv Sharma',
      institutionId: institution.id,
      departmentId: deptCSE.id,
    },
    create: {
      email: 'coordinator.obe@outcome360.edu',
      passwordHash: coordPasswordHash,
      fullName: 'Dr. Rajiv Sharma',
      role: 'ACCREDITATION_COORDINATOR',
      status: 'ACTIVE',
      institutionId: institution.id,
      departmentId: deptCSE.id,
    },
  });

  // 7. Create Auditor
  await prisma.user.upsert({
    where: { email: 'auditor@outcome360.edu' },
    update: {},
    create: {
      email: 'auditor@outcome360.edu',
      passwordHash: auditorPasswordHash,
      fullName: 'Dr. Eleanor Vance',
      role: 'AUDITOR',
      status: 'ACTIVE',
      institutionId: institution.id,
    },
  });

  // -------------------------------------------------------------
  // 7. Academic Programs (B.Tech CSE & ECE)
  // -------------------------------------------------------------
  const programCSE = await prisma.program.upsert({
    where: {
      departmentId_code: {
        departmentId: deptCSE.id,
        code: 'BTECH-CSE',
      },
    },
    update: {},
    create: {
      departmentId: deptCSE.id,
      name: 'Bachelor of Technology in Computer Science & Engineering',
      code: 'BTECH-CSE',
      degree: 'UG',
      durationYears: 4,
      totalSemesters: 8,
      description: 'Undergraduate engineering program accredited by the National Board of Accreditation (NBA) focusing on software systems, algorithms, distributed computing, and artificial intelligence.',
      status: 'ACTIVE',
    },
  });

  const programECE = await prisma.program.upsert({
    where: {
      departmentId_code: {
        departmentId: deptECE.id,
        code: 'BTECH-ECE',
      },
    },
    update: {},
    create: {
      departmentId: deptECE.id,
      name: 'Bachelor of Technology in Electronics & Communication Engineering',
      code: 'BTECH-ECE',
      degree: 'UG',
      durationYears: 4,
      totalSemesters: 8,
      description: 'Undergraduate program covering embedded systems, VLSI design, communication engineering, and signal processing.',
      status: 'ACTIVE',
    },
  });

  // -------------------------------------------------------------
  // 8. Academic Regulations
  // -------------------------------------------------------------
  const regulationR22 = await prisma.academicRegulation.upsert({
    where: {
      programId_code: {
        programId: programCSE.id,
        code: 'R2022',
      },
    },
    update: {},
    create: {
      programId: programCSE.id,
      code: 'R2022',
      name: 'Academic Regulations 2022 (CBCS)',
      effectiveStartYear: 2022,
      totalCreditsRequired: 160,
      status: 'ACTIVE',
    },
  });

  // -------------------------------------------------------------
  // 9. Standard NBA Program Outcomes (POs 1–12) for B.Tech CSE
  // -------------------------------------------------------------
  const nbaPOs = [
    { code: 'PO1', title: 'Engineering Knowledge', description: 'Apply the knowledge of mathematics, science, engineering fundamentals, and an engineering specialization to the solution of complex engineering problems.' },
    { code: 'PO2', title: 'Problem Analysis', description: 'Identify, formulate, review research literature, and analyze complex engineering problems reaching substantiated conclusions using first principles of mathematics, natural sciences, and engineering sciences.' },
    { code: 'PO3', title: 'Design/Development of Solutions', description: 'Design solutions for complex engineering problems and design system components or processes that meet the specified needs with appropriate consideration for public health and safety, and cultural, societal, and environmental considerations.' },
    { code: 'PO4', title: 'Conduct Investigations of Complex Problems', description: 'Use research-based knowledge and research methods including design of experiments, analysis and interpretation of data, and synthesis of the information to provide valid conclusions.' },
    { code: 'PO5', title: 'Modern Tool Usage', description: 'Create, select, and apply appropriate techniques, resources, and modern engineering and IT tools including prediction and modeling to complex engineering activities with an understanding of the limitations.' },
    { code: 'PO6', title: 'The Engineer and Society', description: 'Apply reasoning informed by contextual knowledge to assess societal, health, safety, legal and cultural issues and the consequent responsibilities relevant to professional engineering practice.' },
    { code: 'PO7', title: 'Environment and Sustainability', description: 'Understand the impact of professional engineering solutions in societal and environmental contexts, and demonstrate knowledge of, and need for sustainable development.' },
    { code: 'PO8', title: 'Ethics', description: 'Apply ethical principles and commit to professional ethics and responsibilities and norms of engineering practice.' },
    { code: 'PO9', title: 'Individual and Team Work', description: 'Function effectively as an individual, and as a member or leader in diverse teams, and in multidisciplinary settings.' },
    { code: 'PO10', title: 'Communication', description: 'Communicate effectively on complex engineering activities with the engineering community and with society at large, such as being able to comprehend and write effective reports and design documentation, make effective presentations, and give and receive clear instructions.' },
    { code: 'PO11', title: 'Project Management and Finance', description: 'Demonstrate knowledge and understanding of the engineering and management principles and apply these to one’s own work, as a member and leader in a team, to manage projects and in multidisciplinary environments.' },
    { code: 'PO12', title: 'Life-long Learning', description: 'Recognize the need for, and have the preparation and ability to engage in independent and life-long learning in the broadest context of technological change.' },
  ];

  const createdPOs = {};
  for (const po of nbaPOs) {
    const record = await prisma.programOutcome.upsert({
      where: {
        programId_code: {
          programId: programCSE.id,
          code: po.code,
        },
      },
      update: {},
      create: {
        programId: programCSE.id,
        code: po.code,
        title: po.title,
        description: po.description,
        targetScore: 2.0,
      },
    });
    createdPOs[po.code] = record;
  }

  // -------------------------------------------------------------
  // 10. Program Specific Outcomes (PSOs) for B.Tech CSE
  // -------------------------------------------------------------
  const csPSOs = [
    { code: 'PSO1', title: 'Enterprise Software Engineering', description: 'Ability to specify, design, implement, test and maintain robust, scalable enterprise software solutions using modern programming languages, databases, and architectural patterns.' },
    { code: 'PSO2', title: 'Intelligent Systems & Computing', description: 'Ability to analyze and apply artificial intelligence, machine learning algorithms, and distributed computing to solve data-intensive industrial problems.' },
  ];

  const createdPSOs = {};
  for (const pso of csPSOs) {
    const record = await prisma.programSpecificOutcome.upsert({
      where: {
        programId_code: {
          programId: programCSE.id,
          code: pso.code,
        },
      },
      update: {},
      create: {
        programId: programCSE.id,
        code: pso.code,
        title: pso.title,
        description: pso.description,
        targetScore: 2.0,
      },
    });
    createdPSOs[pso.code] = record;
  }

  // -------------------------------------------------------------
  // 11. Core Courses for B.Tech CSE
  // -------------------------------------------------------------
  const coursesData = [
    { code: 'CS301', name: 'Data Structures and Algorithms', semester: 3, credits: 4.0, lectureHours: 3, tutorialHours: 1, practicalHours: 0, type: 'THEORY', isElective: false, description: 'Fundamental study of linear/non-linear data structures, trees, graphs, sorting, and algorithmic complexity analysis.' },
    { code: 'CS302', name: 'Database Management Systems', semester: 3, credits: 4.0, lectureHours: 3, tutorialHours: 0, practicalHours: 2, type: 'INTEGRATED', isElective: false, description: 'Relational data modeling, normal forms, SQL, indexing, transaction processing, and ACID concurrency control.' },
    { code: 'CS303', name: 'Object Oriented Programming with Java', semester: 3, credits: 3.0, lectureHours: 3, tutorialHours: 0, practicalHours: 0, type: 'THEORY', isElective: false, description: 'Core principles of OOP, encapsulation, polymorphism, collections framework, exception handling, and multithreading.' },
    { code: 'CS311', name: 'Data Structures Laboratory', semester: 3, credits: 1.5, lectureHours: 0, tutorialHours: 0, practicalHours: 3, type: 'PRACTICAL', isElective: false, description: 'Hands-on programming laboratory in C/C++ implementing stacks, queues, trees, graphs, and benchmark search/sort algorithms.' },
    { code: 'CS401', name: 'Operating Systems', semester: 4, credits: 4.0, lectureHours: 3, tutorialHours: 1, practicalHours: 0, type: 'THEORY', isElective: false, description: 'Process management, CPU scheduling, synchronization, deadlock handling, virtual memory management, and file systems.' },
    { code: 'CS402', name: 'Computer Networks', semester: 4, credits: 3.0, lectureHours: 3, tutorialHours: 0, practicalHours: 0, type: 'THEORY', isElective: false, description: 'Layered network architectures, OSI/TCP-IP models, packet routing, congestion control protocols, and network security.' },
  ];

  const createdCourses = {};
  for (const c of coursesData) {
    const courseRecord = await prisma.course.upsert({
      where: {
        programId_code: {
          programId: programCSE.id,
          code: c.code,
        },
      },
      update: {},
      create: {
        programId: programCSE.id,
        regulationId: regulationR22.id,
        code: c.code,
        name: c.name,
        semester: c.semester,
        credits: c.credits,
        lectureHours: c.lectureHours,
        tutorialHours: c.tutorialHours,
        practicalHours: c.practicalHours,
        type: c.type,
        isElective: c.isElective,
        description: c.description,
        status: 'ACTIVE',
      },
    });
    createdCourses[c.code] = courseRecord;
  }

  // -------------------------------------------------------------
  // 12. Course Outcomes (CO1 to CO5) for CS301 (Data Structures)
  // -------------------------------------------------------------
  const cs301COs = [
    { code: 'CO1', description: 'Analyze asymptotic time and space computational complexity of algorithms using Big-O notation.', bloomLevel: 'L4_ANALYZE', targetPercentage: 65.0 },
    { code: 'CO2', description: 'Apply linear data structures (arrays, linked lists, stacks, queues) to solve real-world buffering and processing problems.', bloomLevel: 'L3_APPLY', targetPercentage: 60.0 },
    { code: 'CO3', description: 'Implement hierarchical non-linear data structures including binary search trees, AVL trees, and heaps for efficient retrieval.', bloomLevel: 'L3_APPLY', targetPercentage: 60.0 },
    { code: 'CO4', description: 'Evaluate graph representation models, minimum spanning tree algorithms, and shortest-path routing techniques.', bloomLevel: 'L5_EVALUATE', targetPercentage: 60.0 },
    { code: 'CO5', description: 'Design optimal hash tables and collision resolution strategies for high-throughput dictionary key-value lookups.', bloomLevel: 'L6_CREATE', targetPercentage: 55.0 },
  ];

  const createdCOs = {};
  for (const co of cs301COs) {
    const coRecord = await prisma.courseOutcome.upsert({
      where: {
        courseId_code: {
          courseId: createdCourses['CS301'].id,
          code: co.code,
        },
      },
      update: {},
      create: {
        courseId: createdCourses['CS301'].id,
        code: co.code,
        description: co.description,
        bloomLevel: co.bloomLevel,
        targetPercentage: co.targetPercentage,
      },
    });
    createdCOs[co.code] = coRecord;
  }

  // -------------------------------------------------------------
  // 13. CO-PO & CO-PSO Mappings for CS301
  // -------------------------------------------------------------
  const copoData = [
    { co: 'CO1', po: 'PO1', level: 3, justification: 'Direct application of foundational discrete mathematics and algorithmic principles.' },
    { co: 'CO1', po: 'PO2', level: 3, justification: 'Mathematical formulation of asymptotic worst-case and average-case boundaries.' },
    { co: 'CO2', po: 'PO1', level: 3, justification: 'Application of standard linear memory models and stack/queue abstractions.' },
    { co: 'CO2', po: 'PO2', level: 2, justification: 'Problem decomposition into sequential and queue-based processing steps.' },
    { co: 'CO2', po: 'PO3', level: 3, justification: 'Design of custom dynamic data containers for application state storage.' },
    { co: 'CO3', po: 'PO1', level: 3, justification: 'Application of recursive and balanced binary search tree structures.' },
    { co: 'CO3', po: 'PO2', level: 3, justification: 'Complex query lookup analysis and rebalancing cost trade-offs.' },
    { co: 'CO3', po: 'PO3', level: 2, justification: 'Designing hierarchical indices for database engines and file systems.' },
    { co: 'CO4', po: 'PO1', level: 3, justification: 'Mathematical graph theory formulation (Dijkstra, Kruskal, Prim).' },
    { co: 'CO4', po: 'PO2', level: 3, justification: 'Investigation of cyclic dependencies, topological orderings, and network paths.' },
    { co: 'CO4', po: 'PO3', level: 3, justification: 'Engineering network routing topologies and pathfinding algorithms.' },
    { co: 'CO5', po: 'PO1', level: 3, justification: 'Mathematical hash functions and uniform distribution theory.' },
    { co: 'CO5', po: 'PO2', level: 3, justification: 'Collision load factor analysis and performance degradation profiling.' },
    { co: 'CO5', po: 'PO3', level: 3, justification: 'Creation of persistent cache stores and in-memory key-value indexes.' },
  ];

  for (const m of copoData) {
    if (createdCOs[m.co] && createdPOs[m.po]) {
      await prisma.coPoMapping.upsert({
        where: {
          courseOutcomeId_programOutcomeId: {
            courseOutcomeId: createdCOs[m.co].id,
            programOutcomeId: createdPOs[m.po].id,
          },
        },
        update: {},
        create: {
          courseOutcomeId: createdCOs[m.co].id,
          programOutcomeId: createdPOs[m.po].id,
          correlationLevel: m.level,
          justification: m.justification,
        },
      });
    }
  }

  // Map to PSOs
  const copsoData = [
    { co: 'CO1', pso: 'PSO1', level: 3, justification: 'Foundation of memory and runtime efficiency in production software.' },
    { co: 'CO2', pso: 'PSO1', level: 3, justification: 'Implementation of fundamental memory buffers and queuing systems.' },
    { co: 'CO3', pso: 'PSO1', level: 3, justification: 'Building tree search structures for enterprise backend databases.' },
    { co: 'CO4', pso: 'PSO2', level: 3, justification: 'Graph traversal is critical for knowledge graphs and AI state-space search.' },
    { co: 'CO5', pso: 'PSO1', level: 3, justification: 'Designing production cache engines (Redis-style key-value stores).' },
  ];

  for (const m of copsoData) {
    if (createdCOs[m.co] && createdPSOs[m.pso]) {
      await prisma.coPsoMapping.upsert({
        where: {
          courseOutcomeId_programSpecificOutcomeId: {
            courseOutcomeId: createdCOs[m.co].id,
            programSpecificOutcomeId: createdPSOs[m.pso].id,
          },
        },
        update: {},
        create: {
          courseOutcomeId: createdCOs[m.co].id,
          programSpecificOutcomeId: createdPSOs[m.pso].id,
          correlationLevel: m.level,
          justification: m.justification,
        },
      });
    }
  }

  // -------------------------------------------------------------
  // 14. Course Offering for CS301
  // -------------------------------------------------------------
  const facultyUser = await prisma.user.findUnique({
    where: { email: 'faculty.cse@outcome360.edu' },
  });

  const offeringCS301 = await prisma.courseOffering.upsert({
    where: {
      courseId_academicYear_semester_section: {
        courseId: createdCourses['CS301'].id,
        academicYear: '2024-2025',
        semester: 3,
        section: 'A',
      },
    },
    update: {},
    create: {
      courseId: createdCourses['CS301'].id,
      academicYear: '2024-2025',
      semester: 3,
      section: 'A',
      facultyId: facultyUser ? facultyUser.id : null,
      status: 'ACTIVE',
    },
  });

  // -------------------------------------------------------------
  // 15. Students (Batch 2022-2026) & Enrollments
  // -------------------------------------------------------------
  const studentsList = [
    { roll: '22CSE001', reg: '12401001', name: 'Aarav Sharma', email: 'aarav.22cse@apextech.edu' },
    { roll: '22CSE002', reg: '12401002', name: 'Ananya Verma', email: 'ananya.22cse@apextech.edu' },
    { roll: '22CSE003', reg: '12401003', name: 'Rohan Patel', email: 'rohan.22cse@apextech.edu' },
    { roll: '22CSE004', reg: '12401004', name: 'Priya Nair', email: 'priya.22cse@apextech.edu' },
    { roll: '22CSE005', reg: '12401005', name: 'Aditya Singh', email: 'aditya.22cse@apextech.edu' },
    { roll: '22CSE006', reg: '12401006', name: 'Sneha Kulkarni', email: 'sneha.22cse@apextech.edu' },
    { roll: '22CSE007', reg: '12401007', name: 'Vikram Reddy', email: 'vikram.22cse@apextech.edu' },
    { roll: '22CSE008', reg: '12401008', name: 'Meera Iyer', email: 'meera.22cse@apextech.edu' },
    { roll: '22CSE009', reg: '12401009', name: 'Kabir Das', email: 'kabir.22cse@apextech.edu' },
    { roll: '22CSE010', reg: '12401010', name: 'Tanvi Gupta', email: 'tanvi.22cse@apextech.edu' },
  ];

  const createdStudents = [];
  for (const s of studentsList) {
    const student = await prisma.student.upsert({
      where: {
        institutionId_rollNumber: {
          institutionId: institution.id,
          rollNumber: s.roll,
        },
      },
      update: {},
      create: {
        institutionId: institution.id,
        departmentId: deptCSE.id,
        rollNumber: s.roll,
        registerNumber: s.reg,
        fullName: s.name,
        email: s.email,
        batch: '2022-2026',
        currentSemester: 3,
        status: 'ACTIVE',
      },
    });
    createdStudents.push(student);

    // Enroll in CS301 offering
    await prisma.enrollment.upsert({
      where: {
        courseOfferingId_studentId: {
          courseOfferingId: offeringCS301.id,
          studentId: student.id,
        },
      },
      update: {},
      create: {
        courseOfferingId: offeringCS301.id,
        studentId: student.id,
        status: 'ENROLLED',
      },
    });
  }

  // -------------------------------------------------------------
  // 16. Assessments & Question Blueprints (IA-1, IA-2, SEE)
  // -------------------------------------------------------------
  // IA-1 (30 Marks): Q1a (5 - CO1), Q1b (5 - CO1), Q2 (10 - CO2), Q3 (10 - CO3)
  const assessmentIA1 = await prisma.assessment.upsert({
    where: {
      courseOfferingId_code: {
        courseOfferingId: offeringCS301.id,
        code: 'IA1',
      },
    },
    update: {},
    create: {
      courseOfferingId: offeringCS301.id,
      name: 'Internal Assessment 1 (IA-1)',
      code: 'IA1',
      type: 'CIE',
      maxMarks: 30,
      weightage: 0.2,
      status: 'PUBLISHED',
    },
  });

  const ia1QuestionsData = [
    { qNum: 'Q1a', max: 5.0, co: 'CO1', bloom: 'L2_UNDERSTAND', desc: 'Define Big-O asymptotic notation and prove f(n)=3n+2 is O(n).' },
    { qNum: 'Q1b', max: 5.0, co: 'CO1', bloom: 'L4_ANALYZE', desc: 'Compare worst-case time complexities of linear search vs binary search.' },
    { qNum: 'Q2', max: 10.0, co: 'CO2', bloom: 'L3_APPLY', desc: 'Design an algorithm to reverse a singly linked list in-place.' },
    { qNum: 'Q3', max: 10.0, co: 'CO3', bloom: 'L3_APPLY', desc: 'Construct a Binary Search Tree for values [45, 12, 78, 34, 89, 23, 67].' },
  ];

  const createdQuestions = {};
  for (const q of ia1QuestionsData) {
    const qRecord = await prisma.assessmentQuestion.upsert({
      where: {
        assessmentId_questionNumber: {
          assessmentId: assessmentIA1.id,
          questionNumber: q.qNum,
        },
      },
      update: {},
      create: {
        assessmentId: assessmentIA1.id,
        questionNumber: q.qNum,
        maxMarks: q.max,
        courseOutcomeId: createdCOs[q.co].id,
        bloomLevel: q.bloom,
        description: q.desc,
      },
    });
    createdQuestions[`IA1_${q.qNum}`] = qRecord;
  }

  // IA-2 (30 Marks): Q1 (10 - CO3), Q2 (10 - CO4), Q3 (10 - CO5)
  const assessmentIA2 = await prisma.assessment.upsert({
    where: {
      courseOfferingId_code: {
        courseOfferingId: offeringCS301.id,
        code: 'IA2',
      },
    },
    update: {},
    create: {
      courseOfferingId: offeringCS301.id,
      name: 'Internal Assessment 2 (IA-2)',
      code: 'IA2',
      type: 'CIE',
      maxMarks: 30,
      weightage: 0.2,
      status: 'PUBLISHED',
    },
  });

  const ia2QuestionsData = [
    { qNum: 'Q1', max: 10.0, co: 'CO3', bloom: 'L3_APPLY', desc: 'Perform AVL Tree rotations to maintain height-balance after insertions.' },
    { qNum: 'Q2', max: 10.0, co: 'CO4', bloom: 'L5_EVALUATE', desc: 'Apply Dijkstra algorithm to compute single-source shortest paths on graph G.' },
    { qNum: 'Q3', max: 10.0, co: 'CO5', bloom: 'L6_CREATE', desc: 'Design an open-addressing double hashing table with load factor alpha < 0.7.' },
  ];

  for (const q of ia2QuestionsData) {
    const qRecord = await prisma.assessmentQuestion.upsert({
      where: {
        assessmentId_questionNumber: {
          assessmentId: assessmentIA2.id,
          questionNumber: q.qNum,
        },
      },
      update: {},
      create: {
        assessmentId: assessmentIA2.id,
        questionNumber: q.qNum,
        maxMarks: q.max,
        courseOutcomeId: createdCOs[q.co].id,
        bloomLevel: q.bloom,
        description: q.desc,
      },
    });
    createdQuestions[`IA2_${q.qNum}`] = qRecord;
  }

  // -------------------------------------------------------------
  // 17. Seed Real Student Marks Ledger
  // -------------------------------------------------------------
  // Base realistic marks distribution per student for IA-1
  const ia1Scores = [
    [4.5, 4.0, 9.0, 8.5], // 22CSE001 (Aarav): High scorer
    [4.0, 4.5, 8.5, 9.0], // 22CSE002 (Ananya): High scorer
    [3.5, 3.5, 7.5, 8.0], // 22CSE003 (Rohan): Medium
    [4.0, 3.0, 8.0, 7.5], // 22CSE004 (Priya): Medium
    [5.0, 4.5, 9.5, 9.0], // 22CSE005 (Aditya): Top scorer
    [3.0, 3.0, 6.5, 6.0], // 22CSE006 (Sneha): Average
    [4.0, 4.0, 8.0, 8.5], // 22CSE007 (Vikram): Medium
    [4.5, 3.5, 8.5, 8.0], // 22CSE008 (Meera): Medium-high
    [2.5, 2.0, 5.0, 5.5], // 22CSE009 (Kabir): Struggling student
    [4.0, 4.0, 9.0, 8.5], // 22CSE010 (Tanvi): High
  ];

  const ia1QKeys = ['IA1_Q1a', 'IA1_Q1b', 'IA1_Q2', 'IA1_Q3'];

  for (let sIdx = 0; sIdx < createdStudents.length; sIdx++) {
    const student = createdStudents[sIdx];
    const scores = ia1Scores[sIdx];

    for (let qIdx = 0; qIdx < ia1QKeys.length; qIdx++) {
      const qKey = ia1QKeys[qIdx];
      const question = createdQuestions[qKey];

      await prisma.studentMark.upsert({
        where: {
          questionId_studentId: {
            questionId: question.id,
            studentId: student.id,
          },
        },
        update: {},
        create: {
          courseOfferingId: offeringCS301.id,
          questionId: question.id,
          studentId: student.id,
          marksObtained: scores[qIdx],
          status: 'PRESENT',
        },
      });
    }
  }

  // -------------------------------------------------------------
  // 18. Seed NBA Accreditation Cycle & Evidence Documents
  // -------------------------------------------------------------
  const nbaCriteria = [
    {
      code: 'CRITERION_1',
      title: 'Vision, Mission & Program Educational Objectives',
      maxMarks: 60,
      achievedMarks: 52,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '1.1', title: 'State the Vision and Mission of Department and Institute', maxMarks: 25, achievedMarks: 22 },
        { code: '1.2', title: 'State the Program Educational Objectives (PEOs)', maxMarks: 15, achievedMarks: 13 },
        { code: '1.3', title: 'Indicate where and how PEOs are published and disseminated', maxMarks: 10, achievedMarks: 9 },
        { code: '1.4', title: 'State the process for establishing the Vision and Mission', maxMarks: 10, achievedMarks: 8 },
      ],
    },
    {
      code: 'CRITERION_2',
      title: 'Program Curriculum and Teaching-Learning Processes',
      maxMarks: 120,
      achievedMarks: 102,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '2.1', title: 'Program Curriculum alignment with POs/PSOs', maxMarks: 40, achievedMarks: 35 },
        { code: '2.2', title: 'Teaching-Learning Process (Pedagogy & ICT Tools)', maxMarks: 80, achievedMarks: 67 },
      ],
    },
    {
      code: 'CRITERION_3',
      title: 'Course Outcomes and Program Outcomes (Attainment & Evaluation)',
      maxMarks: 120,
      achievedMarks: 108,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '3.1', title: 'Establish the correlation between the courses and the POs & PSOs', maxMarks: 20, achievedMarks: 19 },
        { code: '3.2', title: 'Attainment of Course Outcomes (CIE + SEE calculations)', maxMarks: 50, achievedMarks: 46 },
        { code: '3.3', title: 'Attainment of Program Outcomes and Program Specific Outcomes', maxMarks: 50, achievedMarks: 43 },
      ],
    },
    {
      code: 'CRITERION_4',
      title: 'Students\' Performance',
      maxMarks: 150,
      achievedMarks: 115,
      status: 'PARTIAL',
      subCriteria: [
        { code: '4.1', title: 'Enrolment Ratio & Intake capacity', maxMarks: 20, achievedMarks: 18 },
        { code: '4.2', title: 'Success rate in the stipulated period of the program', maxMarks: 40, achievedMarks: 28 },
        { code: '4.3', title: 'Academic Performance in Second Year onwards', maxMarks: 15, achievedMarks: 12 },
        { code: '4.4', title: 'Placement, Higher Studies and Entrepreneurship', maxMarks: 40, achievedMarks: 32 },
        { code: '4.5', title: 'Professional Activities & Student Chapters', maxMarks: 35, achievedMarks: 25 },
      ],
    },
    {
      code: 'CRITERION_5',
      title: 'Faculty Information and Contributions',
      maxMarks: 200,
      achievedMarks: 155,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '5.1', title: 'Student-Faculty Ratio (SFR <= 1:15 target)', maxMarks: 20, achievedMarks: 16 },
        { code: '5.2', title: 'Faculty Cadre Proportion (Prof / Assoc Prof / Asst Prof)', maxMarks: 25, achievedMarks: 18 },
        { code: '5.3', title: 'Faculty Qualification (Ph.D percentage)', maxMarks: 25, achievedMarks: 20 },
        { code: '5.4', title: 'Faculty Retention rate (>3 years)', maxMarks: 25, achievedMarks: 21 },
        { code: '5.5', title: 'Innovations by the Faculty in Teaching and Learning', maxMarks: 20, achievedMarks: 16 },
        { code: '5.6', title: 'Faculty as participants in FDPs/STTPs', maxMarks: 15, achievedMarks: 12 },
        { code: '5.7', title: 'Research and Development (Papers, Grants, Patents)', maxMarks: 70, achievedMarks: 52 },
      ],
    },
    {
      code: 'CRITERION_6',
      title: 'Facilities and Technical Support',
      maxMarks: 80,
      achievedMarks: 68,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '6.1', title: 'Adequate and well-equipped laboratories', maxMarks: 30, achievedMarks: 26 },
        { code: '6.2', title: 'Technical manpower in laboratories', maxMarks: 20, achievedMarks: 17 },
        { code: '6.3', title: 'Computing facilities & Wi-Fi bandwidth', maxMarks: 30, achievedMarks: 25 },
      ],
    },
    {
      code: 'CRITERION_7',
      title: 'Continuous Improvement (CQI Actions)',
      maxMarks: 50,
      achievedMarks: 42,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '7.1', title: 'Actions taken based on results of evaluation of each of the POs & PSOs', maxMarks: 20, achievedMarks: 18 },
        { code: '7.2', title: 'Academic Audit and actions taken thereof', maxMarks: 10, achievedMarks: 8 },
        { code: '7.3', title: 'Improvement in Placement, Higher Studies and Entrepreneurship', maxMarks: 10, achievedMarks: 8 },
        { code: '7.4', title: 'Improvement in the quality of students admitted to the program', maxMarks: 10, achievedMarks: 8 },
      ],
    },
    {
      code: 'CRITERION_8',
      title: 'First Year Academics',
      maxMarks: 50,
      achievedMarks: 38,
      status: 'PARTIAL',
      subCriteria: [
        { code: '8.1', title: 'First Year Student-Faculty Ratio', maxMarks: 10, achievedMarks: 8 },
        { code: '8.2', title: 'Qualification of Faculty Teaching First Year Common Courses', maxMarks: 10, achievedMarks: 8 },
        { code: '8.3', title: 'First Year Academic Performance', maxMarks: 15, achievedMarks: 10 },
        { code: '8.4', title: 'Attainment of Course Outcomes of first year courses', maxMarks: 15, achievedMarks: 12 },
      ],
    },
    {
      code: 'CRITERION_9',
      title: 'Student Support Systems',
      maxMarks: 50,
      achievedMarks: 44,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '9.1', title: 'Mentoring system to help at individual levels', maxMarks: 15, achievedMarks: 14 },
        { code: '9.2', title: 'Feedback analysis and reward/corrective measures', maxMarks: 15, achievedMarks: 13 },
        { code: '9.3', title: 'Career Guidance, Training, Placement support', maxMarks: 10, achievedMarks: 9 },
        { code: '9.4', title: 'Entrepreneurship Cell & Incubation support', maxMarks: 10, achievedMarks: 8 },
      ],
    },
    {
      code: 'CRITERION_10',
      title: 'Governance, Institutional Support & Financial Resources',
      maxMarks: 120,
      achievedMarks: 101,
      status: 'COMPLIANT',
      subCriteria: [
        { code: '10.1', title: 'Organization, Governance and Transparency', maxMarks: 40, achievedMarks: 34 },
        { code: '10.2', title: 'Budget Allocation, Utilization, and Public Accounting', maxMarks: 30, achievedMarks: 25 },
        { code: '10.3', title: 'Program Specific Budget Allocation and Utilization', maxMarks: 30, achievedMarks: 26 },
        { code: '10.4', title: 'Library and Internet facilities', maxMarks: 20, achievedMarks: 16 },
      ],
    },
  ];

  let cycle = await prisma.accreditationCycle.findFirst({
    where: {
      institutionId: institution.id,
      programId: programCSE.id,
      framework: 'NBA_TIER_1',
    },
  });

  if (!cycle) {
    cycle = await prisma.accreditationCycle.create({
      data: {
        institutionId: institution.id,
        programId: programCSE.id,
        framework: 'NBA_TIER_1',
        academicYear: '2024-2025',
        status: 'IN_PROGRESS',
        targetScore: 750,
        achievedScore: 825,
        criteriaData: JSON.stringify(nbaCriteria),
      },
    });
  }

  // Seed Evidence Documents
  const evidenceFilesToSeed = [
    {
      criteriaCode: 'CRITERION_3',
      title: 'CS301 Course Master File & Lesson Plan',
      fileName: 'CS301_Course_File_R2022.pdf',
      fileSize: 4256000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/CS301_Course_File_R2022.pdf',
      tags: 'Course File, Syllabus, Lesson Plan, Rubrics',
      verified: true,
      uploadedBy: 'Anuj Goyal',
      courseOfferingId: offeringCS301.id,
    },
    {
      criteriaCode: 'CRITERION_3',
      title: 'IA-1 & IA-2 Question Blueprint & Blooms Mapping',
      fileName: 'CS301_Assessments_Blueprint.pdf',
      fileSize: 1845000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/CS301_Assessments_Blueprint.pdf',
      tags: 'Assessment, Bloom Levels, Blueprint',
      verified: true,
      uploadedBy: 'Ankit Kumar',
      courseOfferingId: offeringCS301.id,
    },
    {
      criteriaCode: 'CRITERION_3',
      title: 'Direct CO Attainment Calculation Ledger',
      fileName: 'CS301_CO_Attainment_Report.pdf',
      fileSize: 2150000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/CS301_CO_Attainment_Report.pdf',
      tags: 'Attainment, CIE, SEE, Thresholds',
      verified: true,
      uploadedBy: 'Riddhima Gangwar',
      courseOfferingId: offeringCS301.id,
    },
    {
      criteriaCode: 'CRITERION_3',
      title: 'NBA SAR Criterion 3.3 PO Attainment Rollup Matrix',
      fileName: 'BTECH_CSE_PO_Attainment_Matrix.pdf',
      fileSize: 3560000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/BTECH_CSE_PO_Attainment_Matrix.pdf',
      tags: 'PO Attainment, PSO, Direct, Indirect',
      verified: true,
      uploadedBy: 'Raushan Kumar',
      courseOfferingId: offeringCS301.id,
    },
    {
      criteriaCode: 'CRITERION_1',
      title: 'Department Academic Advisory Board (DAAB) Meeting Minutes',
      fileName: 'CSE_DAAB_Minutes_PEO_Review.pdf',
      fileSize: 2680000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/CSE_DAAB_Minutes_PEO_Review.pdf',
      tags: 'PEO, Vision, Mission, DAAB Minutes',
      verified: true,
      uploadedBy: 'Dr. Ramesh Sharma',
    },
    {
      criteriaCode: 'CRITERION_2',
      title: 'Curriculum Structure & Academic Regulations R2022',
      fileName: 'Academic_Regulations_R2022_Curriculum.pdf',
      fileSize: 3120000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/Academic_Regulations_R2022_Curriculum.pdf',
      tags: 'Curriculum, AICTE Model, 160 Credits',
      verified: true,
      uploadedBy: 'Anuj Goyal',
    },
    {
      criteriaCode: 'CRITERION_7',
      title: 'Continuous Quality Improvement (CQI) Action Plan Report',
      fileName: 'CSE_CQI_Action_Plan_2024.pdf',
      fileSize: 1940000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/CSE_CQI_Action_Plan_2024.pdf',
      tags: 'CQI, Remedial, Actions Taken, Gap Analysis',
      verified: true,
      uploadedBy: 'Ankit Kumar',
    },
    {
      criteriaCode: 'CRITERION_6',
      title: 'Computing Facilities & High-Performance Lab Inventory',
      fileName: 'CSE_Computing_Laboratories_Infrastructure.pdf',
      fileSize: 5410000,
      fileType: 'application/pdf',
      storagePath: '/uploads/evidence/CSE_Computing_Laboratories_Infrastructure.pdf',
      tags: 'Laboratories, Software, High-Speed Internet',
      verified: true,
      uploadedBy: 'Raushan Kumar',
    },
  ];

  for (const doc of evidenceFilesToSeed) {
    const existing = await prisma.evidenceFile.findFirst({
      where: {
        institutionId: institution.id,
        fileName: doc.fileName,
      },
    });

    if (!existing) {
      await prisma.evidenceFile.create({
        data: {
          institutionId: institution.id,
          cycleId: cycle.id,
          criteriaCode: doc.criteriaCode,
          title: doc.title,
          fileName: doc.fileName,
          fileSize: doc.fileSize,
          fileType: doc.fileType,
          storagePath: doc.storagePath,
          tags: doc.tags,
          verified: doc.verified,
          uploadedBy: doc.uploadedBy,
          courseOfferingId: doc.courseOfferingId || null,
        },
      });
    }
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
