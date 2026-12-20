import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { hashToken } from '@/lib/security-tokens';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();
    if (!token || !password) return NextResponse.json({ error: 'Token and new password required' }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
    const entry = await prisma.passwordResetToken.findUnique({ where: { token: hashToken(String(token)) } });
    if (!entry || entry.used || entry.expiresAt < new Date()) return NextResponse.json({ error: 'Link expired. Request a new one.' }, { status: 400 });
    const hashed = await bcrypt.hash(password, 12);
    await prisma.$transaction([
      prisma.user.update({ where: { email: entry.email }, data: { passwordHash: hashed } }),
      prisma.passwordResetToken.update({ where: { id: entry.id }, data: { used: true } }),
    ]);
    return NextResponse.json({ ok: true, message: 'Password reset. Please login.' });
  } catch { return NextResponse.json({ error: 'Reset failed' }, { status: 500 }); }
}
