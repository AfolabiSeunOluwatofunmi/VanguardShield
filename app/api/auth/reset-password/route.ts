import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();
    if (!token || !password) return NextResponse.json({ error: 'Token and new password required' }, { status: 400 });
    if (password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    const store = (global as any).__resetStore as Map<string, any> | undefined;
    const entry = store?.get(token);
    if (!entry || entry.expires < Date.now()) return NextResponse.json({ error: 'Link expired. Request a new one.' }, { status: 400 });
    const hashed = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { email: entry.email }, data: { passwordHash: hashed } });
    store?.delete(token);
    return NextResponse.json({ ok: true, message: 'Password reset. Please login.' });
  } catch (e: any) { return NextResponse.json({ error: e?.message || 'Reset failed' }, { status: 500 }); }
}
