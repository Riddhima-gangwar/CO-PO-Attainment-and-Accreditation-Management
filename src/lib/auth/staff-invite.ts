import { createHash, randomBytes } from 'node:crypto';

export const inviteStatus = 'PENDING_INVITE';
export const inviteLifetime = 24 * 60 * 60 * 1000;

export function generateInvitePassword() {
  return randomBytes(18).toString('base64url');
}

// Separate invitation credentials from the password reset token namespace.
export function inviteDigest(password: string) {
  return 'invite:' + createHash('sha256').update(password).digest('hex');
}
