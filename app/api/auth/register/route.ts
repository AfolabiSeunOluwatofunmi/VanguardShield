import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();
    if (!name || !email || !password) return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    if (password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
    const cleanEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) return NextResponse.json({ error: 'Email already registered. Please login.' }, { status: 400 });
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { name: name.trim(), email: cleanEmail, passwordHash: hashed, plan: 'FREE', role: 'BUYER', isVerified: false } });
    const token = signToken(user.id, user.email, user.plan);
    const res = NextResponse.json({ ok: true, status: 'success', message: 'Account created. Please verify your email.', user: { id: user.id, name: user.name, email: user.email, plan: user.plan, isVerified: false } });
    res.cookies.set('token', token, { httpOnly: true, path: '/', maxAge: 60*60*24*7, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    return res;
  } catch (e: any) { console.log('[REGISTER ERROR]', e?.message); return NextResponse.json({ error: e?.message || 'Register failed' }, { status: 500 }); }
}
