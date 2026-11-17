import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'vanguard_super_secure_enterprise_jwt_secret_2026_key!';
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

export async function POST(request: Request) {
  try {
    if (!PAYSTACK_SECRET_KEY) {
      return NextResponse.json({ error: 'Payment gateway configuration missing.' }, { status: 500 });
    }

    const cookieStore = cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Authentication required to complete purchase.' }, { status: 401 });
    }

    const decoded: any = jwt.verify(token, JWT_SECRET);
    const buyer = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!buyer) {
      return NextResponse.json({ error: 'Buyer account not found.' }, { status: 404 });
    }

    const body = await request.json();
    const { productId } = body;

    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required.' }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || product.status === 'DRAFT' || product.status === 'ARCHIVED' || product.status === 'UNPUBLISHED') {
      return NextResponse.json({ error: 'Product is unavailable or unpublished.' }, { status: 404 });
    }

    const reference = `VS-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const commissionNGN = Math.round(product.priceNGN * 0.1);
    const creatorEarnsNGN = product.priceNGN - commissionNGN;

    const order = await prisma.order.create({
      data: {
        buyerId: buyer.id,
        totalNGN: product.priceNGN,
        status: 'PENDING',
        paystackRef: reference,
        items: {
          create: [
            {
              productId: product.id,
              creatorId: product.creatorId,
              priceNGN: product.priceNGN,
              commissionNGN,
              creatorEarnsNGN,
              creatorEarning: creatorEarnsNGN,
            },
          ],
        },
      },
    });

    const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: buyer.email,
        amount: Math.round(product.priceNGN * 100),
        reference: order.paystackRef,
        callback_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/checkout/verify`,
        metadata: {
          orderId: order.id,
          productId: product.id,
          buyerId: buyer.id,
        },
      }),
    });

    const paystackData = await paystackRes.json();

    if (!paystackData.status) {
      await prisma.order.update({
        where: { id: order.id },
        data: { status: 'FAILED' },
      });
      return NextResponse.json({ error: paystackData.message || 'Paystack initialization failed.' }, { status: 400 });
    }

    return NextResponse.json({
      status: 'success',
      authorizationUrl: paystackData.data.authorization_url,
      reference: order.paystackRef,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error during checkout initialization.' }, { status: 500 });
  }
}
