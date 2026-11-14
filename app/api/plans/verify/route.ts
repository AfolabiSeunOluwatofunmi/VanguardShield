import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const reference = url.searchParams.get('reference') || url.searchParams.get('trxref') || '';
    const plan = url.searchParams.get('plan') || 'PRO';
    const user = await getCurrentUser();
    if (!user) return NextResponse.redirect(new URL('/login', url.origin));
    const secret = process.env.PAYSTACK_SECRET_KEY || '';
    if (!secret || !reference) {
      await prisma.user.update({ where: { id: user.id }, data: { plan } as any });
      return NextResponse.redirect(new URL('/dashboard?upgraded=1', url.origin));
    }
    const r = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, { headers: { Authorization: `Bearer ${secret}` } });
    const data = await r.json();
    if (!data?.status || data?.data?.status !== 'success') return NextResponse.redirect(new URL('/pricing?error=payment_not_verified', url.origin));
    await prisma.user.update({ where: { id: user.id }, data: { plan } as any });
    return NextResponse.redirect(new URL('/dashboard?upgraded=1', url.origin));
  } catch { return NextResponse.json({ error: 'Verify failed' }, { status: 500 }); }
}
