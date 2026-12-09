import { redirect } from 'next/navigation';
import { getRoleDashboardPath } from '@/lib/auth/roles';
import { getCurrentSession } from '@/lib/auth/session';

export async function portalActor() {
  const actor = await getCurrentSession();
  if (!actor) redirect('/login');
  if (!['SUPER_ADMIN','INSTITUTION_ADMIN'].includes(actor.role)) redirect(getRoleDashboardPath(actor.role));
  return actor;
}
