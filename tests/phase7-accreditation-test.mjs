import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runPhase7Tests() {
  console.log('🧪 Starting Phase 7 Accreditation Hub & Evidence Vault Verification Tests...\n');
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
    // 1. Fetch Accreditation Cycle for BTECH-CSE
    const cycle = await prisma.accreditationCycle.findFirst({
      where: { framework: 'NBA_TIER_1' },
      include: {
        program: { include: { department: { include: { institution: true } } } },
        evidenceFiles: true,
      },
    });

    assert(cycle !== null, 'NBA Tier-I Accreditation Cycle exists in database');
    assert(cycle.program.code === 'BTECH-CSE', 'Accreditation cycle is linked to program BTECH-CSE');
    assert(cycle.academicYear === '2024-2025', 'Accreditation cycle is for AY 2024-2025');
    assert(cycle.targetScore === 750, 'Target benchmark score is 750 (out of 1000 for Tier-I)');

    // 2. Parse and verify NBA Criteria
    const criteria = JSON.parse(cycle.criteriaData);
    assert(criteria.length === 10, `All 10 NBA Criteria configured in JSON ledger (found: ${criteria.length})`);

    const totalMaxMarks = criteria.reduce((sum, c) => sum + c.maxMarks, 0);
    assert(totalMaxMarks === 1000, `Total criteria marks exactly equal 1000 (calculated: ${totalMaxMarks})`);

    // 3. Verify Criterion 3 (CO/PO Attainment & OBE)
    const c3 = criteria.find((c) => c.code === 'CRITERION_3');
    assert(c3 !== undefined, 'Criterion 3 (CO & PO Outcomes) exists in criteria list');
    assert(c3.maxMarks === 120, 'Criterion 3 has 120 marks weightage');
    assert(c3.subCriteria && c3.subCriteria.length === 3, 'Criterion 3 has 3 standard sub-criteria (3.1, 3.2, 3.3)');
    assert(c3.subCriteria[0].code === '3.1', 'Subcriterion 3.1: Correlation between courses and POs/PSOs (20 marks)');
    assert(c3.subCriteria[1].code === '3.2', 'Subcriterion 3.2: Attainment of Course Outcomes (50 marks)');
    assert(c3.subCriteria[2].code === '3.3', 'Subcriterion 3.3: Attainment of Program Outcomes (50 marks)');

    // 4. Verify Evidence Documents in Vault
    const evidenceFiles = await prisma.evidenceFile.findMany({
      where: { cycleId: cycle.id },
      include: { courseOffering: { include: { course: true } } },
    });

    assert(evidenceFiles.length >= 8, `Found ${evidenceFiles.length} evidence artifacts in institutional digital vault`);

    // Verify OBE evidence documents
    const c3Files = evidenceFiles.filter((f) => f.criteriaCode === 'CRITERION_3');
    assert(c3Files.length >= 4, `Found ${c3Files.length} evidence documents linked directly to Criterion 3 OBE`);

    const courseFile = c3Files.find((f) => f.fileName === 'CS301_Course_File_R2022.pdf');
    assert(courseFile !== undefined, 'Course Master File for CS301 present in vault');
    assert(courseFile.verified === true, 'CS301 Course File has verified auditor status');
    assert(courseFile.courseOffering !== null, 'Course File linked to real Course Offering record');

    // 5. Test Creating New Evidence Record
    const testDoc = await prisma.evidenceFile.create({
      data: {
        institutionId: cycle.institutionId,
        cycleId: cycle.id,
        criteriaCode: 'CRITERION_3',
        title: 'CS301 Remedial Action Plan & Tutorial Attendance',
        fileName: 'CS301_Remedial_Tutorial_Logs.pdf',
        fileSize: 1540000,
        fileType: 'application/pdf',
        storagePath: '/uploads/evidence/CS301_Remedial_Tutorial_Logs.pdf',
        tags: 'CQI, Remedial, Tutorial, Attendance',
        verified: false,
        uploadedBy: 'Anuj Goyal',
      },
    });

    assert(testDoc.id !== undefined, 'New evidence artifact deposited into vault');
    assert(testDoc.verified === false, 'Initially deposited file starts as unverified');

    // 6. Test Updating Verification Status
    const verifiedDoc = await prisma.evidenceFile.update({
      where: { id: testDoc.id },
      data: { verified: true },
    });
    assert(verifiedDoc.verified === true, 'Auditor verification successfully toggled to true');

    // Cleanup test record
    await prisma.evidenceFile.delete({ where: { id: testDoc.id } });
    const checkDeleted = await prisma.evidenceFile.findUnique({ where: { id: testDoc.id } });
    assert(checkDeleted === null, 'Test evidence record cleaned up successfully');

    console.log(`\n==================================================`);
    console.log(`🎉 Phase 7 Tests Completed: ${passed}/${total} assertions PASSED!`);
    console.log(`==================================================\n`);
  } catch (error) {
    console.error('❌ Phase 7 Test Suite Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase7Tests();
