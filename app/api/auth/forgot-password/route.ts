import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateSecureToken, hashToken } from '@/lib/security-tokens';
import { sendPasswordResetEmail } from '@/lib/email';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const generic = NextResponse.json({ ok: true, message: 'If account exists, reset link sent to email.' });
    if (!cleanEmail) return generic;
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) return generic;
    const token = generateSecureToken();
    await prisma.passwordResetToken.deleteMany({ where: { email: cleanEmail, used: false } });
    await prisma.passwordResetToken.create({ data: { email: cleanEmail, token: hashToken(token), expiresAt: new Date(Date.now() + 1000*60*60) } });
    const base = process.env.NEXT_PUBLIC_APP_URL || 'https://vanguardshield.com';
    await sendPasswordResetEmail(cleanEmail, `${base}/reset-password?token=${token}`);
    return generic;
  } catch { return NextResponse.json({ ok: true, message: 'If account exists, reset link sent to email.' }); }
}
