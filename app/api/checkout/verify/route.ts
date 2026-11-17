import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const reference = searchParams.get('reference');

    if (!reference) {
      return NextResponse.json({ error: 'Transaction reference is required.' }, { status: 400 });
    }

    const existingOrder = await prisma.order.findUnique({
      where: { paystackRef: reference },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: 'Order record not found.' }, { status: 404 });
    }

    // Prevent duplicate verification processing if already PAID
    if (existingOrder.status === 'PAID') {
      return NextResponse.json({
        status: 'success',
        message: 'Order already verified.',
        order: existingOrder,
      });
    }

    // Verify directly against Paystack API
    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      },
    });

    const verifyData = await verifyRes.json();

    if (verifyData.status && verifyData.data.status === 'success') {
      // Confirm amount paid matches expected order amount (in Kobo)
      const expectedKobo = Math.round(existingOrder.totalNGN * 100);
      if (verifyData.data.amount < expectedKobo) {
        return NextResponse.json({ error: 'Amount mismatch detected. Verification halted.' }, { status: 400 });
      }

      const updatedOrder = await prisma.order.update({
        where: { id: existingOrder.id },
        data: { status: 'PAID' },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      return NextResponse.json({
        status: 'success',
        message: 'Payment verified successfully.',
        order: updatedOrder,
      });
    } else {
      await prisma.order.update({
        where: { id: existingOrder.id },
        data: { status: 'FAILED' },
      });
      return NextResponse.json({ error: 'Payment verification failed or was abandoned.' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Server error while verifying payment.' }, { status: 500 });
  }
}
