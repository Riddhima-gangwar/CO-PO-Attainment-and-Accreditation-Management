import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'Passwordless demo login is disabled. Please sign in at /login with your credentials.' },
    { status: 403 }
  );
}
