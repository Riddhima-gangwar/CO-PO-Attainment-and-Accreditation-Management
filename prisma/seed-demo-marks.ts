/**
 * Tier 1 Demo Marks & Course Exit Survey Seeder (Idempotent, Upsert-Only, No Deletes)
 * Target: CS301 Sec A, all assessments, all 50 students (leaving 22CSE001 MTE empty for live OMR demo).
 *
 * SAFETY: Aborts unless DATABASE_URL host contains "ep-sparkling-water".
 * Run manually: npx tsx prisma/seed-demo-marks.ts
 */

import { PrismaClient } from '@prisma/client';

// 1. Mandatory DB Safety Check
const dbUrl = process.env.DATABASE_URL || '';
let dbHost = 'UNKNOWN';
try {
  const parsed = new URL(dbUrl);
  dbHost = parsed.hostname;
} catch {
  console.error('ABORT: Invalid or missing DATABASE_URL.');
  process.exit(1);
}
console.log(`Target DB Host: ${dbHost}`);
if (!dbHost.includes('ep-sparkling-water')) {
  console.error('ABORT: DATABASE_URL host does not contain "ep-sparkling-water". Refusing to run.');
  process.exit(1);
}

const prisma = new PrismaClient();
const isDryRun = process.argv.includes('--dry-run');
if (isDryRun) console.log('MODE: --dry-run (READ-ONLY, no DB writes)');

// 2. Deterministic PRNG (Mulberry32)
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

async function main() {
  const rng = createRng(20261209);

  // Find CS301 Sec A offering
  const offering = await prisma.courseOffering.findFirst({
    where: {
      section: 'A',
      course: { code: 'CS301' },
    },
    include: {
      course: {
        include: {
          courseOutcomes: { orderBy: { code: 'asc' } },
        },
      },
      assessments: {
        include: {
          questions: {
            include: { courseOutcome: true },
            orderBy: { questionNumber: 'asc' },
          },
        },
      },
      enrollments: {
        include: { student: true },
        orderBy: { student: { rollNumber: 'asc' } },
      },
    },
  });

  if (!offering) {
    throw new Error('CS301 Sec A offering not found.');
  }

  console.log(`Found offering: ${offering.course.code} Sec ${offering.section} (${offering.enrollments.length} students)`);

  // Report CO -> Question mapping coverage
  const coQuestionMap = new Map<string, string[]>();
  for (const co of offering.course.courseOutcomes) {
    coQuestionMap.set(co.code, []);
  }
  for (const a of offering.assessments) {
    for (const q of a.questions) {
      const list = coQuestionMap.get(q.courseOutcome.code) || [];
      list.push(`${a.code}:${q.questionNumber}(${q.maxMarks}M)`);
      coQuestionMap.set(q.courseOutcome.code, list);
    }
  }
  console.log('\nCO -> Question Mapping Coverage:');
  for (const [coCode, qs] of coQuestionMap.entries()) {
    console.log(`  ${coCode}: ${qs.length > 0 ? qs.join(', ') : 'NO MAPPED QUESTIONS'}`);
  }

  // Ability bands: 15% strong, 50% average, 25% below average, 10% weak
  const students = offering.enrollments.map((e) => e.student);
  const studentAbility = new Map<string, number>();
  students.forEach((s, idx) => {
    const pct = idx / Math.max(1, students.length);
    let base = 0.72;
    if (pct < 0.15) base = 0.86 + rng() * 0.10;       // Strong (86-96%)
    else if (pct < 0.65) base = 0.66 + rng() * 0.15;  // Average (66-81%)
    else if (pct < 0.90) base = 0.52 + rng() * 0.11;  // Below Avg (52-63%)
    else base = 0.34 + rng() * 0.14;                  // Weak (34-48%)
    studentAbility.set(s.id, base);
  });

  // CO difficulty multipliers: CO1, CO2, CO3, CO4, CO6 above target; CO5 slightly below target
  const coDifficulty: Record<string, number> = {
    CO1: 1.05,
    CO2: 1.02,
    CO3: 1.00,
    CO4: 1.03,
    CO5: 0.74, // Intentionally harder -> lands slightly below 60% target for Continuous Improvement story
    CO6: 1.01,
  };

  let upsertedMarks = 0;
  const rowsPerAsmt: Record<string, number> = {};
  const bandCounts = { Strong: 0, Average: 0, BelowAvg: 0, Weak: 0 };
  students.forEach((_, idx) => {
    const pct = idx / Math.max(1, students.length);
    if (pct < 0.15) bandCounts.Strong += 1;
    else if (pct < 0.65) bandCounts.Average += 1;
    else if (pct < 0.90) bandCounts.BelowAvg += 1;
    else bandCounts.Weak += 1;
  });

  // In-memory tracking for --dry-run projections
  const coStuTotals = new Map<string, Map<string, { scored: number; max: number }>>();
  const stuOverallTotals = new Map<string, { scored: number; max: number }>();

  for (const asmt of offering.assessments) {
    const isMte = asmt.code.toUpperCase().includes('MTE');
    rowsPerAsmt[asmt.code] = 0;
    for (const stu of students) {
      // Leave 22CSE001 MTE empty for live OMR scan demo
      if (isMte && stu.rollNumber === '22CSE001') {
        continue;
      }
      const ability = studentAbility.get(stu.id) ?? 0.70;
      for (const q of asmt.questions) {
        const diff = coDifficulty[q.courseOutcome.code] ?? 1.0;
        const noise = (rng() - 0.5) * 0.12;
        const ratio = clamp(ability * diff + noise, 0.1, 1.0);
        const marks = Math.round(q.maxMarks * ratio * 2) / 2;

        // Track for projection
        const coCode = q.courseOutcome.code;
        if (!coStuTotals.has(coCode)) coStuTotals.set(coCode, new Map());
        const cm = coStuTotals.get(coCode)!;
        const prevC = cm.get(stu.id) || { scored: 0, max: 0 };
        cm.set(stu.id, { scored: prevC.scored + marks, max: prevC.max + q.maxMarks });

        const prevO = stuOverallTotals.get(stu.id) || { scored: 0, max: 0 };
        stuOverallTotals.set(stu.id, { scored: prevO.scored + marks, max: prevO.max + q.maxMarks });

        if (!isDryRun) {
          await prisma.studentMark.upsert({
            where: {
              questionId_studentId: {
                questionId: q.id,
                studentId: stu.id,
              },
            },
            update: { marksObtained: marks, status: 'PRESENT' },
            create: {
              courseOfferingId: offering.id,
              questionId: q.id,
              studentId: stu.id,
              marksObtained: marks,
              status: 'PRESENT',
            },
          });
        }
        upsertedMarks += 1;
        rowsPerAsmt[asmt.code] += 1;
      }
    }
  }

  // Generate raw Course Exit Survey responses (50 students x each CO, rating 1-3)
  const surveyResponses: Array<{ studentId: string; rollNumber: string; ratings: Record<string, number> }> = [];
  for (const stu of students) {
    const ability = studentAbility.get(stu.id) ?? 0.70;
    const ratings: Record<string, number> = {};
    for (const co of offering.course.courseOutcomes) {
      const diff = coDifficulty[co.code] ?? 1.0;
      const raw = 1.0 + 2.0 * clamp(ability * diff + (rng() - 0.5) * 0.25, 0, 1);
      ratings[co.code] = Math.round(clamp(raw, 1, 3));
    }
    surveyResponses.push({ studentId: stu.id, rollNumber: stu.rollNumber, ratings });
  }

  console.log(`\n${isDryRun ? '[DRY-RUN] Would upsert' : 'Upserted'} ${upsertedMarks} StudentMark rows:`);
  for (const [acode, cnt] of Object.entries(rowsPerAsmt)) {
    console.log(`  ${acode}: ${cnt} rows`);
  }
  console.log('Ability Bands:', bandCounts);
  console.log('\nProjected CO Attainment (>=60% pass rule):');
  for (const co of offering.course.courseOutcomes) {
    const cm = coStuTotals.get(co.code);
    if (!cm || cm.size === 0) {
      console.log(`  ${co.code}: 0% (Level 0 - no mapped questions)`);
      continue;
    }
    let passed = 0;
    for (const v of cm.values()) {
      if (v.max > 0 && (v.scored / v.max) * 100 >= 60) passed += 1;
    }
    const passPct = Math.round((passed / cm.size) * 1000) / 10;
    const lvl = passPct >= 70 ? 3 : passPct >= 60 ? 2 : passPct >= 50 ? 1 : 0;
    console.log(`  ${co.code}: ${passPct}% (${passed}/${cm.size}) -> Level ${lvl}`);
  }
  const grades = { 'O/A+ (>=85%)': 0, 'A (75-84%)': 0, 'B+ (65-74%)': 0, 'B (55-64%)': 0, 'Below 55%': 0 };
  for (const v of stuOverallTotals.values()) {
    const pct = v.max > 0 ? (v.scored / v.max) * 100 : 0;
    if (pct >= 85) grades['O/A+ (>=85%)'] += 1;
    else if (pct >= 75) grades['A (75-84%)'] += 1;
    else if (pct >= 65) grades['B+ (65-74%)'] += 1;
    else if (pct >= 55) grades['B (55-64%)'] += 1;
    else grades['Below 55%'] += 1;
  }
  console.log('Projected Grade Distribution:', grades);
  console.log(`Generated ${surveyResponses.length} raw Course Exit Survey responses.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
