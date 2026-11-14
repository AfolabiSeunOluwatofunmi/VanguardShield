import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { PLANS } from '@/lib/plans';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please login first, then try Upgrade again.' }, { status: 401 });

    const { plan } = await req.json();
    if (!plan || !PLANS[plan as keyof typeof PLANS] || plan === "FREE") {
      return NextResponse.json({ error: 'Invalid plan. Choose Pro or Premium.' }, { status: 400 });
    }
    if ((user as any).plan === plan) {
      return NextResponse.json({ error: `You are already on ${plan} plan.` }, { status: 400 });
    }

    const amountNGN = PLANS[plan as keyof typeof PLANS].priceNGN;
    const secret = process.env.PAYSTACK_SECRET_KEY || '';
    const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // DEV MODE: No Paystack key = Upgrade instantly for testing (so button NEVER dead)
    if (!secret || secret.trim() === '') {
      await prisma.user.update({ where: { id: user.id }, data: { plan } as any });
      return NextResponse.json({ ok: true, devMode: true, message: `DEV MODE: Upgraded to ${plan} instantly for testing. Add Paystack key for real payment.`, plan });
    }

    // REAL MODE: Paystack
    const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secret}` },
      body: JSON.stringify({
        email: user.email,
        amount: amountNGN * 100,
        callback_url: `${base}/api/plans/verify?plan=${plan}`,
        metadata: { userId: user.id, plan },
      }),
    });
    const data = await paystackRes.json();
    if (!paystackRes.ok || !data?.status) {
      return NextResponse.json({ error: `Paystack error: ${data?.message || 'Check Paystack key in .env'}` }, { status: 400 });
    }
    return NextResponse.json({ ok: true, url: data.data.authorization_url, reference: data.data.reference });
  } catch (e: any) {
    console.log('[UPGRADE ERROR]', e?.message);
    return NextResponse.json({ error: e?.message || 'Upgrade failed' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ ok: true, message: 'Upgrade API is working. Use POST to upgrade.', plans: PLANS });
}