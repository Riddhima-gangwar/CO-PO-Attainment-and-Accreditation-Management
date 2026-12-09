import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { inviteDigest, inviteStatus } from '@/lib/auth/staff-invite';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { createSessionToken, setSessionCookie } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const normalizedInput = email.trim().toLowerCase();

    // 1. Find user in database by exact email, username with domain, or role alias
    let user = await prisma.user.findUnique({
      where: { email: normalizedInput },
      include: {
        institution: true,
        department: true,
      },
    });

    if (!user) {
      const withDomain = normalizedInput.includes('@') ? normalizedInput : `${normalizedInput}@outcome360.edu`;
      user = await prisma.user.findUnique({
        where: { email: withDomain },
        include: {
          institution: true,
          department: true,
        },
      });
    }

    if (!user) {
      const aliasMap: Record<string, string> = {
        'hod': 'hod.cse@outcome360.edu',
        'faculty': 'faculty.cse@outcome360.edu',
      };
      const targetEmail = aliasMap[normalizedInput];
      if (targetEmail) {
        user = await prisma.user.findUnique({
          where: { email: targetEmail },
          include: {
            institution: true,
            department: true,
          },
        });
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (user.status === inviteStatus) {
      const tokenHash = inviteDigest(password);
      const invite = await prisma.passwordResetToken.findFirst({
        where: { userId: user.id, tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
        select: { id: true },
      });
      if (!invite) return NextResponse.json({ error: 'Invalid or expired temporary password. Ask your administrator to resend the invitation.' }, { status: 401 });
      if (!body.newPassword) return NextResponse.json({ requiresPasswordSetup: true });
      if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || Buffer.byteLength(body.newPassword) > 72 || body.newPassword === password)
        return NextResponse.json({ error: 'Choose a different password of at least 8 characters and at most 72 bytes.' }, { status: 400 });
      const passwordHash = await hashPassword(body.newPassword);
      const invitedUser = user;
      const activated = await prisma.$transaction(async tx => {
        const claim = await tx.passwordResetToken.updateMany({ where: { id: invite.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
        if (!claim.count) return false;
        const change = await tx.user.updateMany({ where: { id: invitedUser.id, status: inviteStatus }, data: { status: 'ACTIVE', passwordHash, tokenVersion: { increment: 1 } } });
        if (!change.count) return false;
        await tx.auditLog.create({ data: { institutionId: invitedUser.institutionId, userId: invitedUser.id, entityId: invitedUser.id, entityType: 'USER', action: 'ACCEPT_STAFF_INVITATION' } });
        return true;
      });
      if (!activated) return NextResponse.json({ error: 'Invitation is no longer valid.' }, { status: 409 });
      user.tokenVersion++;
    } else {
      if (user.status !== 'ACTIVE') return NextResponse.json({ error: 'Your account is deactivated. Contact your administrator.' }, { status: 403 });
      if (!(await verifyPassword(password, user.passwordHash))) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    // 3. Create Session Token
    const sessionPayload = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      institutionId: user.institutionId,
      departmentId: user.departmentId,
      tokenVersion: user.tokenVersion,
    };

    const token = await createSessionToken(sessionPayload);
    await setSessionCookie(token);

    // 4. Update last login timestamp & log audit event
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    await logAuditEvent({
      userId: user.id,
      institutionId: user.institutionId,
      action: 'LOGIN',
      entityType: 'USER',
      entityId: user.id,
      details: { email: user.email, role: user.role },
      ipAddress: clientIp,
    });

    // 5. Return sanitized user data
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        institution: user.institution
          ? {
              id: user.institution.id,
              name: user.institution.name,
              code: user.institution.code,
            }
          : null,
        department: user.department
          ? {
              id: user.department.id,
              name: user.department.name,
              code: user.department.code,
            }
          : null,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An unexpected internal server error occurred' },
      { status: 500 }
    );
  }
}
