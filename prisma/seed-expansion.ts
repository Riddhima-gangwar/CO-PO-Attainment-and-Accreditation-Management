/**
 * Idempotent Sample Data Expansion (Upsert-Only, No Deletes)
 * - Adds 100 more sample students (22CSE051..22CSE150) grouped into pre-built Sec B (50) & Sec C (50)
 * - Adds 4 more faculty members in CSE
 * - Ensures CS301 Sec B and Sec C offerings exist with enrollments
 *
 * Run: npx tsx prisma/seed-expansion.ts
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Rohan', 'Sneha', 'Kabir', 'Ishita', 'Vikram', 'Priya', 'Aditya', 'Meera',
  'Siddharth', 'Neha', 'Arjun', 'Kavya', 'Rahul', 'Divya', 'Karan', 'Pooja', 'Nikhil', 'Riya',
  'Varun', 'Shreya', 'Harsh', 'Tanvi', 'Yash', 'Manish', 'Komal', 'Gaurav', 'Nandini', 'Tushar',
];
const LAST_NAMES = [
  'Sharma', 'Verma', 'Kulkarni', 'Patel', 'Mehta', 'Nair', 'Singh', 'Gupta', 'Reddy', 'Joshi',
  'Malhotra', 'Kapoor', 'Chopra', 'Bansal', 'Goyal', 'Gill', 'Sandhu', 'Dhillon', 'Tiwari', 'Mishra',
];

async function main() {
  const inst = await prisma.institution.findFirst({ where: { status: 'ACTIVE' } });
  const dept = await prisma.department.findFirst({ where: { code: 'CSE' } });
  const course = await prisma.course.findFirst({ where: { code: 'CS301' } });
  if (!inst || !dept || !course) {
    throw new Error('Base institution, CSE department, or CS301 course not found.');
  }

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Add 4 more Faculty members
  const newFaculty = [
    { email: 'priya.nair@outcome360.edu', fullName: 'Dr. Priya Nair' },
    { email: 'rajeshwar.k@outcome360.edu', fullName: 'Prof. Rajeshwar Kulkarni' },
    { email: 'ananya.d@outcome360.edu', fullName: 'Dr. Ananya Deshmukh' },
    { email: 'vikram.s@outcome360.edu', fullName: 'Prof. Vikram Singhania' },
  ];

  const createdFaculty: Array<{ id: string; fullName: string }> = [];
  for (const f of newFaculty) {
    const u = await prisma.user.upsert({
      where: { email: f.email },
      update: { fullName: f.fullName, role: 'FACULTY', status: 'ACTIVE', departmentId: dept.id, institutionId: inst.id },
      create: {
        email: f.email,
        passwordHash,
        fullName: f.fullName,
        role: 'FACULTY',
        institutionId: inst.id,
        departmentId: dept.id,
        status: 'ACTIVE',
      },
    });
    createdFaculty.push({ id: u.id, fullName: u.fullName });
  }
  console.log(`Upserted ${createdFaculty.length} faculty members.`);

  // 2. Ensure CS301 Sec B & Sec C offerings exist
  const sections = [
    { section: 'B', facultyId: createdFaculty[0].id, startRoll: 51, endRoll: 100 },
    { section: 'C', facultyId: createdFaculty[1].id, startRoll: 101, endRoll: 150 },
  ];

  let totalStudents = 0;
  let totalEnrollments = 0;

  for (const sec of sections) {
    const offering = await prisma.courseOffering.upsert({
      where: {
        courseId_academicYear_semester_section: {
          courseId: course.id,
          academicYear: '2026-27',
          semester: 5,
          section: sec.section,
        },
      },
      update: { status: 'ACTIVE' },
      create: {
        courseId: course.id,
        academicYear: '2026-27',
        semester: 5,
        section: sec.section,
        facultyId: sec.facultyId,
        status: 'ACTIVE',
      },
    });

    for (let r = sec.startRoll; r <= sec.endRoll; r++) {
      const roll = `22CSE${String(r).padStart(3, '0')}`;
      const reg = `12401${String(r).padStart(3, '0')}`;
      const fname = `${FIRST_NAMES[r % FIRST_NAMES.length]} ${LAST_NAMES[(r * 3) % LAST_NAMES.length]}`;
      const st = await prisma.student.upsert({
        where: { institutionId_rollNumber: { institutionId: inst.id, rollNumber: roll } },
        update: { fullName: fname, status: 'ACTIVE' },
        create: {
          institutionId: inst.id,
          departmentId: dept.id,
          rollNumber: roll,
          registerNumber: reg,
          fullName: fname,
          email: `${roll.toLowerCase()}@outcome360.edu`,
          batch: '2022-2026',
          currentSemester: 5,
          status: 'ACTIVE',
        },
      });
      totalStudents += 1;

      await prisma.enrollment.upsert({
        where: { courseOfferingId_studentId: { courseOfferingId: offering.id, studentId: st.id } },
        update: { status: 'ENROLLED' },
        create: {
          courseOfferingId: offering.id,
          studentId: st.id,
          status: 'ENROLLED',
        },
      });
      totalEnrollments += 1;
    }
  }

  console.log(`Upserted ${totalStudents} students (Sec B: 50, Sec C: 50) and ${totalEnrollments} enrollments.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
