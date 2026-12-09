import prisma from '@/lib/prisma';
import { adminContext, adminFailure, staffMutation, userFields } from '@/lib/admin/governance';

export async function GET() {
  try {
    const { institutionId, actorId, role } = await adminContext();
    const [users, departments] = await Promise.all([
      prisma.user.findMany({ where: { institutionId, role: { not: 'STUDENT' } }, select: userFields, orderBy: { fullName: 'asc' } }),
      prisma.department.findMany({ where: { institutionId, status: 'ACTIVE' }, select: { id: true, code: true, name: true }, orderBy: { code: 'asc' } }),
    ]);
    return Response.json({ users, departments, actorId, role });
  } catch (error) { return adminFailure(error); }
}
export function POST(req: Request) { return staffMutation(req); }
export function PATCH(req: Request) { return staffMutation(req); }
