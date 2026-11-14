import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdPublisher } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const authCheck = await requireAdPublisher();
    if (authCheck.error) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const { productId, title, budgetNGN, durationDays } = await request.json();

    // Law #9: Minimum budget NGN 5,000
    const budget = parseFloat(budgetNGN);
    if (!budget || budget < 5000) {
      return NextResponse.json({ error: 'Law #9 Violation: Minimum ad budget is NGN 5,000.' }, { status: 400 });
    }

    const ad = await prisma.adCampaign.create({
      data: {
        title,
        budgetNGN: budget,
        durationDays: parseInt(durationDays) || 7,
        status: 'ACTIVE',
        productId,
        creatorId: authCheck.user!.userId,
      },
    });

    return NextResponse.json({ status: 'success', ad });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to deploy ad campaign.' }, { status: 500 });
  }
}