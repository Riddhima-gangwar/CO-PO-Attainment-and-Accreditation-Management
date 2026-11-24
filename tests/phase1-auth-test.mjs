import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createSessionToken, verifySessionToken } from '../src/lib/auth/jwt.ts';
import { isAuthorizedRole, hasResourceScope } from '../src/lib/auth/roles.ts';

const prisma = new PrismaClient();

async function runTests() {
  console.log('--- STARTING PHASE 1 VERIFICATION TESTS ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Database Connection & Institution Query
    const institution = await prisma.institution.findFirst({
      where: { OR: [{ code: 'LPU-PUNJAB' }, { code: 'AIT-ENG' }] },
      include: { departments: true },
    });
    assert(institution !== null, 'Default institution (LPU) exists in database');
    assert(institution.departments.length >= 2, 'Default departments (CSE, ECE) exist');

    // 2. User Credentials Verification
    const adminUser = await prisma.user.findUnique({ where: { email: 'admin@outcome360.edu' } });
    assert(adminUser !== null, 'Admin user admin@outcome360.edu exists');
    assert(adminUser.role === 'SUPER_ADMIN', 'Admin has SUPER_ADMIN role');

    const isPasswordValid = await bcrypt.compare('Admin@123', adminUser.passwordHash);
    assert(isPasswordValid === true, 'Admin password matches bcrypt hash');

    const isBadPasswordRejected = !(await bcrypt.compare('WrongPassword', adminUser.passwordHash));
    assert(isBadPasswordRejected === true, 'Bad password is properly rejected');

    // 3. JWT Session Creation & Verification
    const payload = {
      userId: adminUser.id,
      email: adminUser.email,
      fullName: adminUser.fullName,
      role: adminUser.role,
      institutionId: adminUser.institutionId,
    };
    const token = await createSessionToken(payload);
    assert(typeof token === 'string' && token.length > 50, 'JWT session token generated');

    const decoded = await verifySessionToken(token);
    assert(decoded !== null && decoded.userId === adminUser.id, 'Session token verified successfully');

    // 4. Role Hierarchy Tests
    assert(isAuthorizedRole('SUPER_ADMIN', 'INSTITUTION_ADMIN') === true, 'SUPER_ADMIN satisfies INSTITUTION_ADMIN');
    assert(isAuthorizedRole('HOD', 'FACULTY') === true, 'HOD satisfies FACULTY');
    assert(isAuthorizedRole('FACULTY', 'HOD') === false, 'FACULTY does not satisfy HOD');
    assert(isAuthorizedRole('STUDENT', 'FACULTY') === false, 'STUDENT does not satisfy FACULTY');

    // 5. Scope-Based Access Control Tests
    const hodUser = await prisma.user.findUnique({ where: { email: 'hod.cse@outcome360.edu' } });
    const cseDept = institution.departments.find(d => d.code === 'CSE');
    const eceDept = institution.departments.find(d => d.code === 'ECE');

    const hodOwnDeptScope = hasResourceScope({
      userRole: 'HOD',
      userInstitutionId: institution.id,
      userDepartmentId: cseDept.id,
      targetInstitutionId: institution.id,
      targetDepartmentId: cseDept.id,
    });
    assert(hodOwnDeptScope === true, 'HOD has access to their own CSE department');

    const hodOtherDeptScope = hasResourceScope({
      userRole: 'HOD',
      userInstitutionId: institution.id,
      userDepartmentId: cseDept.id,
      targetInstitutionId: institution.id,
      targetDepartmentId: eceDept.id,
    });
    assert(hodOtherDeptScope === false, 'HOD is denied access to other (ECE) department');

    console.log(`\nTEST RESULTS: ${passed} Passed, ${failed} Failed`);
    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
