import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashToken } from '@/lib/security-tokens';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    if (!token) return NextResponse.json({ error: 'Token required' }, { status: 400 });
    const entry = await prisma.verificationToken.findUnique({ where: { token: hashToken(String(token)) } });
    if (!entry || entry.used || entry.expiresAt < new Date()) return NextResponse.json({ error: 'Link expired. Request a new one.' }, { status: 400 });
    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({ where: { email: entry.email }, data: { emailVerified: new Date(), isVerified: true } });
      await tx.verificationToken.update({ where: { id: entry.id }, data: { used: true } });
      return u;
    });
    return NextResponse.json({ ok: true, message: 'Email verified! You can now upload and checkout.', user: { email: user.email } });
  } catch { return NextResponse.json({ error: 'Verify failed' }, { status: 500 }); }
}
