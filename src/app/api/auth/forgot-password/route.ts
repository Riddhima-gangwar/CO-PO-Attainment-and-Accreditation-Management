import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (!rawEmail) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: rawEmail },
      select: { id: true, email: true, fullName: true, status: true },
    });

    // Exist-only rule: do NOT generate token or send email for non-existent/inactive accounts
    if (!user || user.status !== 'ACTIVE') {
      return NextResponse.json({
        success: true,
        emailSent: false,
        message: 'If an active account exists for this email, a reset link has been sent.',
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const origin =
      req.headers.get('origin') ||
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL ? 'https://outcome360.vercel.app' : 'http://localhost:3000');
    const resetUrl = `${origin}/reset-password?token=${rawToken}`;

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT?.trim() || 587);
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, '');

    if (!smtpHost || !smtpUser || !smtpPass) {
      const missingKeys = [
        !smtpHost ? 'SMTP_HOST' : null,
        !smtpUser ? 'SMTP_USER' : null,
        !smtpPass ? 'SMTP_PASS' : null,
      ].filter(Boolean);
      console.warn(`[Outcome360 Password Reset] SMTP not configured (${missingKeys.join(', ')}). Link: ${resetUrl}`);
      return NextResponse.json({
        success: true,
        emailSent: true,
        deliveryMode: 'dev-log',
        missingKeys,
        message: 'If an active account exists for this email, a reset link has been sent.',
      });
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.verify();
    await transporter.sendMail({
      from: process.env.SMTP_FROM?.trim() || smtpUser,
      to: user.email,
      subject: 'Outcome360 Password Reset',
      text: `Hello ${user.fullName},\n\nReset your Outcome360 password using this link (valid for 30 minutes):\n${resetUrl}\n`,
    });

    return NextResponse.json({
      success: true,
      emailSent: true,
      deliveryMode: 'smtp',
      message: 'If an active account exists for this email, a reset link has been sent.',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'Failed to process password reset request.' },
      { status: 500 }
    );
  }
}
