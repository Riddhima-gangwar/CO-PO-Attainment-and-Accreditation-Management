import { NextResponse } from 'next/server';
import { clearSessionCookie, getCurrentSession } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';

export async function POST() {
  try {
    const session = await getCurrentSession();

    if (session) {
      await logAuditEvent({
        userId: session.userId,
        institutionId: session.institutionId,
        action: 'LOGOUT',
        entityType: 'USER',
        entityId: session.userId,
      });
    }

    await clearSessionCookie();

    return NextResponse.json({ success: true, message: 'Successfully logged out' });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'An unexpected internal server error occurred' },
      { status: 500 }
    );
  }
}
