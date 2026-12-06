import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { createSessionToken, verifySessionToken, type SessionPayload } from './jwt';

export { createSessionToken, verifySessionToken, type SessionPayload };

const COOKIE_NAME = 'outcome360_session';

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload || typeof payload.tokenVersion !== 'number') return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      status: true,
      institutionId: true,
      departmentId: true,
      tokenVersion: true,
    },
  });

  if (!dbUser || dbUser.status !== 'ACTIVE' || dbUser.tokenVersion !== payload.tokenVersion) {
    return null;
  }

  return {
    userId: dbUser.id,
    email: dbUser.email,
    fullName: dbUser.fullName,
    role: dbUser.role,
    institutionId: dbUser.institutionId,
    departmentId: dbUser.departmentId,
    tokenVersion: dbUser.tokenVersion,
  };
}

export async function getCurrentUser() {
  const session = await getCurrentSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      institution: true,
      department: true,
    },
  });

  if (!user || user.status !== 'ACTIVE') return null;

  return user;
}
