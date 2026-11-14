import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    const token = signToken(user.id, user.email, user.plan);
    const res = NextResponse.json({ ok: true, status: 'success', message: 'Logged in.', user: { id: user.id, name: user.name, email: user.email, plan: user.plan, isVerified: (user as any).isVerified ?? false } });
    res.cookies.set('token', token, { httpOnly: true, path: '/', maxAge: 60*60*24*7, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    return res;
  } catch (e: any) { console.log('[LOGIN ERROR]', e?.message); return NextResponse.json({ error: 'Login failed. Try again.' }, { status: 500 }); }
}
