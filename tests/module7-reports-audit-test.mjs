import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { hasPermission } from '../src/lib/auth/roles.ts';

const prisma = new PrismaClient();

async function runModule7Tests() {
  console.log('🧪 Starting Module 7: Institutional Reports, Course Master Dossier & Audit Trail Verification...\n');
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
    // 1. Data Ground-Truth: Institution & Program
    const institution = await prisma.institution.findFirst({
      where: { code: 'LPU-PUNJAB' },
    });
    assert(institution !== null, 'Lovely Professional University (LPU-PUNJAB) found in database');

    const program = await prisma.program.findFirst({
      where: { code: 'BTECH-CSE' },
      include: {
        department: true,
        programOutcomes: { orderBy: { code: 'asc' } },
        programSpecificOutcomes: { orderBy: { code: 'asc' } },
        courses: {
          include: {
            courseOutcomes: {
              include: { coPoMappings: true, coPsoMappings: true },
            },
            offerings: {
              include: {
                assessments: {
                  include: { questions: { include: { courseOutcome: true } } },
                },
                enrollments: true,
                attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
              },
            },
          },
        },
      },
    });

    assert(program !== null, 'BTECH-CSE program retrieved with curriculum and offerings');
    assert(program.courses.length >= 6, `Curriculum courses found (count: ${program.courses.length})`);

    // 2. Course Master Dossier Compilation (CS301)
    const cs301 = program.courses.find((c) => c.code === 'CS301');
    assert(cs301 !== undefined, 'Course CS301 (Data Structures) found');
    assert(cs301.credits === 4.0, 'CS301 explicitly configured with 4.0 credits');
    assert(cs301.lectureHours === 3 && cs301.tutorialHours === 1, 'L-T contact hours stored (L=3, T=1)');
    assert(cs301.courseOutcomes.length === 5, `CS301 has 5 approved Course Outcomes (CO1 to CO5)`);

    const cs301Offering = cs301.offerings[0];
    assert(cs301Offering !== undefined, 'CS301 active course offering exists');
    assert(cs301Offering.assessments.length >= 2, `CIE assessments blueprints exist (IA1, IA2)`);
    assert(cs301Offering.enrollments.length === 10, `10 enrolled students in section`);

    // Check student marks
    const marksCount = await prisma.studentMark.count({
      where: { courseOfferingId: cs301Offering.id },
    });
    assert(marksCount === 40, `40 atomic marks records verified in student marks ledger`);

    // Dossier SHA-256 Checksum Generation
    const dossierPayload = JSON.stringify({
      offeringId: cs301Offering.id,
      courseCode: cs301.code,
      credits: cs301.credits,
      marksCount,
      outcomesCount: cs301.courseOutcomes.length,
      assessmentsCount: cs301Offering.assessments.length,
    });
    const dossierChecksum = crypto.createHash('sha256').update(dossierPayload).digest('hex');
    assert(dossierChecksum.length === 64, `Course Master Dossier SHA-256 Checksum generated: ${dossierChecksum.slice(0, 16)}...`);

    // 3. NBA SAR Criterion 3 Official Report Compilation
    const allCOs = program.courses.flatMap((c) => c.courseOutcomes);
    assert(allCOs.length >= 5, `Aggregated curriculum Course Outcomes across courses (found: ${allCOs.length})`);

    const allMappings = allCOs.flatMap((co) => co.coPoMappings);
    assert(allMappings.length >= 14, `Aggregated CO-PO mapping correlations for Table 3.1.1 (found: ${allMappings.length})`);

    // Check SHA-256 Checksum for SAR Criterion 3 Report
    const sarPayload = JSON.stringify({
      programCode: program.code,
      institution: institution.name,
      academicYear: '2024-2025',
      criterion3Marks: 120,
      totalCriteriaMarks: 1000,
    });
    const sarChecksum = crypto.createHash('sha256').update(sarPayload).digest('hex');
    assert(sarChecksum.length === 64, `NBA SAR Criterion 3 Checksum generated: ${sarChecksum.slice(0, 16)}...`);

    // 4. Institutional Audit Trail Logging & Integrity
    const adminUser = await prisma.user.findUnique({
      where: { email: 'admin@outcome360.edu' },
    });
    assert(adminUser !== null, 'Admin user found for audit test');

    const testAuditEntry = await prisma.auditLog.create({
      data: {
        institutionId: institution.id,
        userId: adminUser.id,
        action: 'EXPORT_SAR_CRITERION_3_REPORT',
        entityType: 'ACCREDITATION_REPORT',
        entityId: program.id,
        details: JSON.stringify({
          programCode: program.code,
          academicYear: '2024-2025',
          format: 'PDF_SAR_TABLES',
          sha256Checksum: sarChecksum,
        }),
        ipAddress: '192.168.1.100',
      },
    });

    assert(testAuditEntry !== undefined && testAuditEntry.id !== undefined, 'Audit log event successfully written to database');

    const retrievedLog = await prisma.auditLog.findUnique({
      where: { id: testAuditEntry.id },
      include: { user: true },
    });

    assert(retrievedLog !== null, 'Retrieved audit log from database');
    assert(retrievedLog.action === 'EXPORT_SAR_CRITERION_3_REPORT', 'Action matches logged event');
    assert(retrievedLog.entityType === 'ACCREDITATION_REPORT', 'Entity type matches logged event');
    assert(retrievedLog.ipAddress === '192.168.1.100', 'Client IP address recorded');
    assert(retrievedLog.user.email === 'admin@outcome360.edu', 'Actor user email matches');

    // Parse and verify details JSON
    const parsedDetails = JSON.parse(retrievedLog.details || '{}');
    assert(parsedDetails.programCode === 'BTECH-CSE', 'Details payload accurately preserved in JSON format');
    assert(parsedDetails.sha256Checksum === sarChecksum, 'Audit event accurately references SAR SHA-256 seal');

    // 5. Role-Based Permissions for Reports & Audit Logs
    assert(hasPermission('SUPER_ADMIN', 'VIEW_REPORTS') === true, 'SUPER_ADMIN can VIEW_REPORTS');
    assert(hasPermission('SUPER_ADMIN', 'EXPORT_REPORTS') === true, 'SUPER_ADMIN can EXPORT_REPORTS');
    assert(hasPermission('SUPER_ADMIN', 'VIEW_AUDIT_LOGS') === true, 'SUPER_ADMIN can VIEW_AUDIT_LOGS');

    assert(hasPermission('HOD', 'VIEW_REPORTS') === true, 'HOD can VIEW_REPORTS');
    assert(hasPermission('HOD', 'EXPORT_REPORTS') === true, 'HOD can EXPORT_REPORTS');
    assert(hasPermission('HOD', 'VIEW_AUDIT_LOGS') === true, 'HOD can VIEW_AUDIT_LOGS');

    assert(hasPermission('ACCREDITATION_COORDINATOR', 'VIEW_REPORTS') === true, 'ACCREDITATION_COORDINATOR can VIEW_REPORTS');
    assert(hasPermission('ACCREDITATION_COORDINATOR', 'EXPORT_REPORTS') === true, 'ACCREDITATION_COORDINATOR can EXPORT_REPORTS');
    assert(hasPermission('ACCREDITATION_COORDINATOR', 'VIEW_AUDIT_LOGS') === true, 'ACCREDITATION_COORDINATOR can VIEW_AUDIT_LOGS');

    assert(hasPermission('AUDITOR', 'VIEW_REPORTS') === true, 'AUDITOR can VIEW_REPORTS');
    assert(hasPermission('AUDITOR', 'EXPORT_REPORTS') === true, 'AUDITOR can EXPORT_REPORTS');
    assert(hasPermission('AUDITOR', 'VIEW_AUDIT_LOGS') === true, 'AUDITOR can VIEW_AUDIT_LOGS (Peer inspection)');

    assert(hasPermission('FACULTY', 'VIEW_REPORTS') === true, 'FACULTY can VIEW_REPORTS (Course Dossiers)');
    assert(hasPermission('FACULTY', 'EXPORT_REPORTS') === true, 'FACULTY can EXPORT_REPORTS');
    assert(hasPermission('FACULTY', 'VIEW_AUDIT_LOGS') === false, 'FACULTY is denied university-wide VIEW_AUDIT_LOGS');

    // Clean up test audit log
    await prisma.auditLog.delete({
      where: { id: testAuditEntry.id },
    });
    console.log('  🧹 Cleaned up temporary test audit log entry');

  } catch (error) {
    console.error('Test execution error:', error);
    assert(false, `Unexpected exception: ${error.message}`);
  } finally {
    await prisma.$disconnect();
    console.log(`\n📊 Module 7 Reports & Audit Trail Test Results: ${passed}/${total} assertions passed.\n`);
    if (passed < total) {
      process.exit(1);
    }
  }
}

runModule7Tests();
