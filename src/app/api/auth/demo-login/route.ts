import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createSessionToken, setSessionCookie } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  if (process.env.DISABLE_DEMO_LOGIN === 'true') {
    return NextResponse.json({ error: 'Instant demo login is disabled in this environment' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { role } = body;

    const roleEmailMap: Record<string, string> = {
      SUPER_ADMIN: 'admin@outcome360.edu',
      HOD: 'hod.cse@outcome360.edu',
      FACULTY: 'faculty.cse@outcome360.edu',
      ACCREDITATION_COORDINATOR: 'coordinator.obe@outcome360.edu',
      AUDITOR: 'auditor@outcome360.edu',
    };

    const email = roleEmailMap[role];
    if (!email) {
      return NextResponse.json({ error: 'Invalid institutional role requested' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        institution: true,
        department: true,
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      return NextResponse.json({ error: 'Designated user account not found or inactive' }, { status: 404 });
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      institutionId: user.institutionId,
      departmentId: user.departmentId,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Demo authentication error:', error);
    return NextResponse.json({ error: 'Authentication service encountered an unexpected error' }, { status: 500 });
  }
}
