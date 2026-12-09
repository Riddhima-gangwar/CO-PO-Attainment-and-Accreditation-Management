import { hasPermission, ROLE_HIERARCHY, type PermissionAction } from '@/lib/auth/roles';
import { panel } from './styles';

const actions: PermissionAction[] = [
  'VIEW_DASHBOARD', 'VIEW_COURSES', 'EDIT_COURSES', 'VIEW_MAPPINGS', 'EDIT_MAPPINGS', 'APPROVE_MAPPINGS',
  'VIEW_MARKS', 'ENTER_MARKS', 'VIEW_ATTAINMENT', 'CALCULATE_ATTAINMENT', 'VIEW_ACCREDITATION',
  'MANAGE_ACCREDITATION', 'VIEW_REPORTS', 'EXPORT_REPORTS', 'MANAGE_USERS', 'VIEW_AUDIT_LOGS',
];

export function RolePermissions() {
  return <details className={panel}>
    <summary className="cursor-pointer font-bold">Role permissions</summary>
    <dl className="mt-3 divide-y divide-slate-200">
      {Object.keys(ROLE_HIERARCHY).filter(role => role !== 'STUDENT').map(role => (
        <div key={role} className="py-2 text-sm">
          <dt className="font-bold">{role.replaceAll('_', ' ')}</dt>
          <dd>{actions.filter(action => hasPermission(role, action)).map(action => action.toLowerCase().replaceAll('_', ' ')).join(', ')}</dd>
        </div>
      ))}
    </dl>
  </details>;
}
