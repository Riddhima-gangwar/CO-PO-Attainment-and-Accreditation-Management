import { PrismaClient } from '@prisma/client';
import { hasPermission } from '../src/lib/auth/roles.ts';

const prisma = new PrismaClient();

async function runModule6Tests() {
  console.log('🧪 Starting Module 6: NBA / NAAC Accreditation Management & Digital Evidence Vault Verification...\n');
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
    // 1. Data Ground-Truth: Institution and Active NBA Cycle
    const institution = await prisma.institution.findFirst({
      where: { code: 'LPU-PUNJAB' },
    });
    assert(institution !== null, 'Lovely Professional University (LPU-PUNJAB) institution found');

    const program = await prisma.program.findFirst({
      where: { code: 'BTECH-CSE' },
      include: { department: true },
    });
    assert(program !== null, 'Program BTECH-CSE found in database');

    const cycle = await prisma.accreditationCycle.findFirst({
      where: { programId: program.id, framework: 'NBA_TIER_1' },
      include: { evidenceFiles: true },
    });

    assert(cycle !== null, 'NBA Tier-I Accreditation Cycle found for BTECH-CSE');
    assert(cycle.academicYear === '2024-2025', `Accreditation academic year is 2024-2025 (got: ${cycle.academicYear})`);
    assert(cycle.targetScore === 750, `Tier-I qualifying threshold is 750/1000 (got: ${cycle.targetScore})`);

    // 2. Criteria 1 to 10 Breakdown & Weightage Verification
    const criteriaList = JSON.parse(cycle.criteriaData || '[]');
    assert(criteriaList.length === 10, `All 10 NBA criteria configured in criteria data (found: ${criteriaList.length})`);

    const totalWeightage = criteriaList.reduce((acc, c) => acc + (c.maxMarks || 0), 0);
    assert(totalWeightage === 1000, `Total criteria marks exactly equal 1000 (calculated: ${totalWeightage})`);

    // 3. Criterion 3 (CO/PO OBE Outcomes Engine) Structure
    const c3 = criteriaList.find((c) => c.code === 'CRITERION_3');
    assert(c3 !== null && c3 !== undefined, 'Criterion 3 (CO/PO Outcomes) present in ledger');
    assert(c3.maxMarks === 120, `Criterion 3 weightage is 120 marks (got: ${c3.maxMarks})`);
    assert(c3.subCriteria && c3.subCriteria.length === 3, `Criterion 3 has 3 standard sub-criteria (found: ${c3.subCriteria?.length})`);

    const sub31 = c3.subCriteria.find((s) => s.code === '3.1');
    const sub32 = c3.subCriteria.find((s) => s.code === '3.2');
    const sub33 = c3.subCriteria.find((s) => s.code === '3.3');

    assert(sub31 && sub31.maxMarks === 20, 'Sub-criterion 3.1 (Course-PO Articulation) is 20 marks');
    assert(sub32 && sub32.maxMarks === 50, 'Sub-criterion 3.2 (Course Outcome Attainment) is 50 marks');
    assert(sub33 && sub33.maxMarks === 50, 'Sub-criterion 3.3 (Program Outcome Attainment) is 50 marks');

    const subCriteriaSum = (sub31?.maxMarks || 0) + (sub32?.maxMarks || 0) + (sub33?.maxMarks || 0);
    assert(subCriteriaSum === 120, `Criterion 3 sub-criteria sum exactly matches 120 (calculated: ${subCriteriaSum})`);

    // 4. Evidence Vault Digital Artifact Storage
    const existingEvidence = await prisma.evidenceFile.findMany({
      where: { institutionId: institution.id },
      include: {
        courseOffering: {
          include: { course: true },
        },
      },
    });

    assert(existingEvidence.length >= 8, `Existing evidence files in digital vault (found: ${existingEvidence.length})`);

    const c3Evidence = existingEvidence.filter((e) => e.criteriaCode === 'CRITERION_3');
    assert(c3Evidence.length >= 3, `Criterion 3 OBE evidence documents attached (found: ${c3Evidence.length})`);

    const courseFileProof = existingEvidence.find(
      (e) => e.courseOffering && e.courseOffering.course.code === 'CS301'
    );
    assert(courseFileProof !== undefined, 'Course Master File for CS301 present in digital vault');
    assert(courseFileProof.fileType === 'application/pdf', 'Artifact format is standard PDF');

    // 5. Evidence Lifecycle: Deposit New Artifact
    const offering = await prisma.courseOffering.findFirst({
      where: { course: { code: 'CS301' } },
    });

    const testArtifact = await prisma.evidenceFile.create({
      data: {
        institutionId: institution.id,
        cycleId: cycle.id,
        courseOfferingId: offering?.id || null,
        criteriaCode: 'CRITERION_3',
        title: 'CS301 Assessment Blueprint & Attainment Audit Sample',
        fileName: 'CS301_Attainment_Audit_Proof.pdf',
        fileSize: 2048576,
        fileType: 'application/pdf',
        storagePath: '/uploads/evidence/CS301_Attainment_Audit_Proof.pdf',
        tags: 'NBA SAR, Criterion 3, Module 6 Test',
        verified: false, // Initial state: pending audit
        uploadedBy: 'Prof. David Chen (Faculty)',
      },
    });

    assert(testArtifact.id !== undefined, `New evidence artifact deposited into vault (id: ${testArtifact.id})`);
    assert(testArtifact.verified === false, 'Newly deposited artifact initialized to verified: false (pending audit)');

    // 6. Auditor Peer Verification Toggle
    const verifiedArtifact = await prisma.evidenceFile.update({
      where: { id: testArtifact.id },
      data: { verified: true },
    });

    assert(verifiedArtifact.verified === true, 'Auditor verification successfully toggled to true');

    // Toggle back to false
    const reverifiedArtifact = await prisma.evidenceFile.update({
      where: { id: testArtifact.id },
      data: { verified: false },
    });
    assert(reverifiedArtifact.verified === false, 'Auditor verification successfully reverted to false');

    // 7. Role Permissions for Accreditation Governance
    assert(hasPermission('SUPER_ADMIN', 'VIEW_ACCREDITATION') === true, 'SUPER_ADMIN has VIEW_ACCREDITATION permission');
    assert(hasPermission('SUPER_ADMIN', 'MANAGE_ACCREDITATION') === true, 'SUPER_ADMIN has MANAGE_ACCREDITATION permission');
    assert(hasPermission('HOD', 'VIEW_ACCREDITATION') === true, 'HOD has VIEW_ACCREDITATION permission');
    assert(hasPermission('HOD', 'MANAGE_ACCREDITATION') === true, 'HOD has MANAGE_ACCREDITATION permission');
    assert(hasPermission('ACCREDITATION_COORDINATOR', 'VIEW_ACCREDITATION') === true, 'ACCREDITATION_COORDINATOR has VIEW_ACCREDITATION permission');
    assert(hasPermission('ACCREDITATION_COORDINATOR', 'MANAGE_ACCREDITATION') === true, 'ACCREDITATION_COORDINATOR has MANAGE_ACCREDITATION permission');
    assert(hasPermission('AUDITOR', 'VIEW_ACCREDITATION') === true, 'AUDITOR has VIEW_ACCREDITATION permission (Read-Only)');
    assert(hasPermission('AUDITOR', 'MANAGE_ACCREDITATION') === false, 'AUDITOR is strictly blocked from MANAGE_ACCREDITATION');
    assert(hasPermission('FACULTY', 'MANAGE_ACCREDITATION') === false, 'FACULTY is strictly blocked from MANAGE_ACCREDITATION');

    // 8. Cycle Status Transitions
    const originalStatus = cycle.status;
    const updatedCycle = await prisma.accreditationCycle.update({
      where: { id: cycle.id },
      data: { status: 'IN_PROGRESS' },
    });
    assert(updatedCycle.status === 'IN_PROGRESS', 'Cycle status successfully updated to IN_PROGRESS');

    // Revert cycle status back to original
    await prisma.accreditationCycle.update({
      where: { id: cycle.id },
      data: { status: originalStatus },
    });
    console.log(`  🔄 Reverted cycle status to ${originalStatus}`);

    // 9. Clean up test evidence artifact
    await prisma.evidenceFile.delete({
      where: { id: testArtifact.id },
    });
    console.log('  🧹 Cleaned up temporary test evidence artifact');

  } catch (error) {
    console.error('Test execution error:', error);
    assert(false, `Unexpected exception: ${error.message}`);
  } finally {
    await prisma.$disconnect();
    console.log(`\n📊 Module 6 Accreditation & Evidence Vault Test Results: ${passed}/${total} assertions passed.\n`);
    if (passed < total) {
      process.exit(1);
    }
  }
}

runModule6Tests();
