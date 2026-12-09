import nodemailer from 'nodemailer';

export function invitationMailConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.SMTP_FROM?.trim() || user;
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  const base = process.env.NEXT_PUBLIC_APP_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '');
  try {
    const url = new URL('/login', base);
    if (url.protocol !== 'https:' && !(process.env.NODE_ENV === 'development' && ['localhost','127.0.0.1'].includes(url.hostname))) return null;
    return { host, port, user, pass, from, login: url.href };
  } catch { return null; }
}

export async function sendInvitation(email: string, role: string, password: string) {
  const config = invitationMailConfig();
  if (!config) return false;
  const transport = nodemailer.createTransport({
    host: config.host, port: config.port, secure: config.port === 465, requireTLS: true,
    auth: { user: config.user, pass: config.pass },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
  });
  const result = await transport.sendMail({
    from: config.from, to: { name: '', address: email },
    subject: 'Your Outcome360 staff account',
    text: [
      'Your university administrator has invited you to Outcome360.',
      'Role: ' + role, 'Login ID: ' + email, 'Temporary password: ' + password,
      'Sign in: ' + config.login,
      'Use this temporary password within 24 hours. At first sign-in, choose your own password.',
      'If you were not expecting this invitation, contact your university administrator.',
    ].join('\n\n'),
  });
  return result.accepted.length === 1;
}
