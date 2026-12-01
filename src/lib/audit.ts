import prisma from '@/lib/prisma';

export interface AuditLogParams {
  userId?: string | null;
  institutionId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown> | string;
  ipAddress?: string | null;
}

export async function logAuditEvent({
  userId,
  institutionId,
  action,
  entityType,
  entityId,
  details,
  ipAddress,
}: AuditLogParams) {
  try {
    const formattedDetails = typeof details === 'object' ? JSON.stringify(details) : details;
    return await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        institutionId: institutionId || undefined,
        action,
        entityType,
        entityId: entityId || undefined,
        details: formattedDetails || undefined,
        ipAddress: ipAddress || undefined,
      },
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}
