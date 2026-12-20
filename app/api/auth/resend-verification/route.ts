import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { generateSecureToken, hashToken } from '@/lib/security-tokens';
import { sendVerificationEmail } from '@/lib/email';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });
    if (user.isVerified) return NextResponse.json({ ok: true, message: 'Email already verified.' });
    const token = generateSecureToken();
    await prisma.verificationToken.deleteMany({ where: { email: user.email, used: false } });
    await prisma.verificationToken.create({ data: { email: user.email, token: hashToken(token), expiresAt: new Date(Date.now() + 1000*60*60*24) } });
    const base = process.env.NEXT_PUBLIC_APP_URL || 'https://vanguardshield.com';
    await sendVerificationEmail(user.email, `${base}/verify-email?token=${token}`);
    return NextResponse.json({ ok: true, message: 'Verification link sent to your email.' });
  } catch { return NextResponse.json({ error: 'Failed to send verification email' }, { status: 500 }); }
}
