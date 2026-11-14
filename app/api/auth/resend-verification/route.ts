import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Login first' }, { status: 401 });
  const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const store = ((global as any).__verifyStore ||= new Map());
  store.set(token, { email: user.email, expires: Date.now() + 1000*60*60*24 });
  return NextResponse.json({ ok: true, message: 'Verification link created.', verifyUrl: `/verify-email?token=${token}` });
}
