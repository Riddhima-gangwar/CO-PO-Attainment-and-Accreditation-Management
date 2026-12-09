export type SystemRole =
  | 'SUPER_ADMIN'
  | 'INSTITUTION_ADMIN'
  | 'HOD'
  | 'PROGRAM_COORDINATOR'
  | 'ACCREDITATION_COORDINATOR'
  | 'FACULTY'
  | 'AUDITOR'
  | 'STUDENT';

export const ROLE_HIERARCHY: Record<SystemRole, number> = {
  SUPER_ADMIN: 100,
  INSTITUTION_ADMIN: 80,
  HOD: 60,
  ACCREDITATION_COORDINATOR: 55,
  PROGRAM_COORDINATOR: 50,
  FACULTY: 40,
  AUDITOR: 30,
  STUDENT: 10,
};

export function isAuthorizedRole(userRole: string, minimumRole: SystemRole): boolean {
  const userLevel = ROLE_HIERARCHY[userRole as SystemRole] || 0;
  const requiredLevel = ROLE_HIERARCHY[minimumRole] || 0;
  return userLevel >= requiredLevel;
}

export function getRoleDashboardPath(role: string): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'INSTITUTION_ADMIN':
      return '/admin/dashboard';
    case 'HOD':
      return '/hod/dashboard';
    case 'FACULTY':
      return '/faculty/dashboard';
    case 'ACCREDITATION_COORDINATOR':
    case 'PROGRAM_COORDINATOR':
      return '/accreditation/dashboard';
    case 'AUDITOR':
      return '/auditor/dashboard';
    default:
      return '/dashboard';
  }
}

export type PermissionAction =
  | 'VIEW_DASHBOARD'
  | 'VIEW_COURSES'
  | 'EDIT_COURSES'
  | 'VIEW_MAPPINGS'
  | 'EDIT_MAPPINGS'
  | 'APPROVE_MAPPINGS'
  | 'VIEW_MARKS'
  | 'ENTER_MARKS'
  | 'VIEW_ATTAINMENT'
  | 'CALCULATE_ATTAINMENT'
  | 'VIEW_ACCREDITATION'
  | 'MANAGE_ACCREDITATION'
  | 'VIEW_REPORTS'
  | 'EXPORT_REPORTS'
  | 'MANAGE_USERS'
  | 'VIEW_AUDIT_LOGS';

/**
 * Fine-grained capability checks for the 5 key roles.
 * Auditor has read-only access across all academic entities.
 */
export function hasPermission(role: string, action: PermissionAction): boolean {
  if (role === 'SUPER_ADMIN' || role === 'INSTITUTION_ADMIN') {
    return ['VIEW_DASHBOARD','VIEW_ATTAINMENT','MANAGE_USERS','VIEW_AUDIT_LOGS'].includes(action);
  }

  if (role === 'AUDITOR') {
    // Auditor is strictly read-only across all data
    const readOnlyActions: PermissionAction[] = [
      'VIEW_DASHBOARD',
      'VIEW_COURSES',
      'VIEW_MAPPINGS',
      'VIEW_MARKS',
      'VIEW_ATTAINMENT',
      'VIEW_ACCREDITATION',
      'VIEW_REPORTS',
      'EXPORT_REPORTS',
      'VIEW_AUDIT_LOGS',
    ];
    return readOnlyActions.includes(action);
  }

  if (role === 'ACCREDITATION_COORDINATOR' || role === 'PROGRAM_COORDINATOR') {
    const coordinatorActions: PermissionAction[] = [
      'VIEW_DASHBOARD',
      'VIEW_COURSES',
      'VIEW_MAPPINGS',
      'EDIT_MAPPINGS',
      'APPROVE_MAPPINGS',
      'VIEW_MARKS',
      'VIEW_ATTAINMENT',
      'CALCULATE_ATTAINMENT',
      'VIEW_ACCREDITATION',
      'MANAGE_ACCREDITATION',
      'VIEW_REPORTS',
      'EXPORT_REPORTS',
      'VIEW_AUDIT_LOGS',
    ];
    return coordinatorActions.includes(action);
  }

  if (role === 'HOD') {
    const hodActions: PermissionAction[] = [
      'VIEW_DASHBOARD',
      'VIEW_COURSES',
      'EDIT_COURSES',
      'VIEW_MAPPINGS',
      'EDIT_MAPPINGS',
      'APPROVE_MAPPINGS',
      'VIEW_MARKS',
      'VIEW_ATTAINMENT',
      'CALCULATE_ATTAINMENT',
      'VIEW_ACCREDITATION',
      'MANAGE_ACCREDITATION',
      'VIEW_REPORTS',
      'EXPORT_REPORTS',
      'VIEW_AUDIT_LOGS',
    ];
    return hodActions.includes(action);
  }

  if (role === 'FACULTY') {
    const facultyActions: PermissionAction[] = [
      'VIEW_DASHBOARD',
      'VIEW_COURSES',
      'VIEW_MAPPINGS',
      'EDIT_MAPPINGS',
      'VIEW_MARKS',
      'ENTER_MARKS',
      'VIEW_ATTAINMENT',
      'CALCULATE_ATTAINMENT',
      'VIEW_REPORTS',
      'EXPORT_REPORTS',
    ];
    return facultyActions.includes(action);
  }

  return false;
}

export interface ScopeCheckParams {
  userRole: string;
  userInstitutionId?: string | null;
  userDepartmentId?: string | null;
  targetInstitutionId?: string | null;
  targetDepartmentId?: string | null;
}

/**
 * Checks whether a user has resource-level authority to access a target institution/department.
 * Prevents BOLA / IDOR vulnerabilities.
 */
export function hasResourceScope({
  userRole,
  userInstitutionId,
  userDepartmentId,
  targetInstitutionId,
  targetDepartmentId,
}: ScopeCheckParams): boolean {
  // Super Admin can access everything
  if (userRole === 'SUPER_ADMIN') return true;

  // Institution Admin, Accreditation Coordinator, and Auditor operate institution-wide
  if (
    userRole === 'INSTITUTION_ADMIN' ||
    userRole === 'ACCREDITATION_COORDINATOR' ||
    userRole === 'AUDITOR'
  ) {
    return Boolean(userInstitutionId && userInstitutionId === targetInstitutionId);
  }

  // HOD must match both institution and department
  if (userRole === 'HOD') {
    const institutionMatches = Boolean(userInstitutionId && userInstitutionId === targetInstitutionId);
    if (!institutionMatches) return false;
    if (targetDepartmentId) {
      return userDepartmentId === targetDepartmentId;
    }
    return true;
  }

  // Faculty/Program Coordinator must match institution and their department
  if (targetInstitutionId && userInstitutionId !== targetInstitutionId) return false;
  if (targetDepartmentId && userDepartmentId && userDepartmentId !== targetDepartmentId) return false;

  return true;
}
