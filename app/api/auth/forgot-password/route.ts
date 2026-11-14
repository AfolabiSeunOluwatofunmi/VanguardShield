import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) return NextResponse.json({ ok: true, message: 'If account exists, reset link sent.' });
    const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const store = ((global as any).__resetStore ||= new Map());
    store.set(token, { email: cleanEmail, expires: Date.now() + 1000*60*60 });
    return NextResponse.json({ ok: true, message: 'Reset link created.', resetUrl: `/reset-password?token=${token}` });
  } catch (e: any) { return NextResponse.json({ error: e?.message || 'Failed' }, { status: 500 }); }
}
