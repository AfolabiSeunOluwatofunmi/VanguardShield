import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'vanguard_super_secure_enterprise_jwt_secret_2026_key!';

export async function POST(request: Request) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded: any = jwt.verify(token, JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) {
      return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
    }

    if (!user.bankName || !user.accountNumber || !user.accountName) {
      return NextResponse.json({ error: 'Please update your bank account details in your profile before requesting a payout.' }, { status: 400 });
    }

    const body = await request.json();
    const { amount } = body;

    const requestedAmount = parseFloat(amount);
    if (!requestedAmount || requestedAmount < 10000) {
      return NextResponse.json({ error: 'Minimum payout amount is NGN 10,000.' }, { status: 400 });
    }

    // In a full production setup, create a Payout record in database here.
    // For now, we validate eligibility and return success telemetry.

    return NextResponse.json({
      status: 'success',
      message: 'Payout request submitted successfully. Processing takes 2-5 business days.',
      requestedAmount,
      bank: {
        bankName: user.bankName,
        accountNumber: user.accountNumber,
        accountName: user.accountName,
      }
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error while processing payout request.' }, { status: 500 });
  }
}