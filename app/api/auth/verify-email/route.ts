import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    if (!token) return NextResponse.json({ error: 'Token required' }, { status: 400 });
    const store = (global as any).__verifyStore as Map<string, { email: string; expires: number }> | undefined;
    const entry = store?.get(token);
    if (!entry) return NextResponse.json({ error: 'Link expired or server restarted. Go to Dashboard > Click Verify Now to get a fresh link.' }, { status: 400 });
    if (entry.expires < Date.now()) { store?.delete(token); return NextResponse.json({ error: 'Link expired. Request a new one.' }, { status: 400 }); }
    const user = await prisma.user.update({ where: { email: entry.email }, data: { emailVerified: new Date(), isVerified: true } as any });
    store?.delete(token);
    return NextResponse.json({ ok: true, message: 'Email verified! You can now upload and checkout.', user: { email: user.email } });
  } catch (e: any) { return NextResponse.json({ error: e?.message || 'Verify failed' }, { status: 500 }); }
}
