import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const buyer = await getCurrentUser();
    if (!buyer) {
      return NextResponse.json({ error: "Please sign in to complete your purchase." }, { status: 401 });
    }

    const secret = process.env.PAYSTACK_SECRET_KEY?.trim() || "";
    if (!secret) {
      return NextResponse.json(
        { error: "Online payment is temporarily unavailable. Please contact Support." },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const productId = String(body.productId || "");
    if (!productId) {
      return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.status !== "PUBLISHED") {
      return NextResponse.json({ error: "This product is not available for purchase." }, { status: 404 });
    }

    if (product.creatorId === buyer.id) {
      return NextResponse.json({ error: "You cannot purchase your own product." }, { status: 400 });
    }

    const priceNGN = Number(product.priceNGN);
    if (!Number.isFinite(priceNGN) || priceNGN <= 0) {
      return NextResponse.json({ error: "This product has an invalid price." }, { status: 400 });
    }

    const reference = `VS-${Date.now()}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    const commissionNGN = Math.round(priceNGN * 0.1);
    const creatorEarnsNGN = priceNGN - commissionNGN;

    const order = await prisma.order.create({
      data: {
        buyerId: buyer.id,
        totalNGN: priceNGN,
        status: "PENDING",
        currency: "NGN",
        paystackRef: reference,
        items: {
          create: [{
            productId: product.id,
            creatorId: product.creatorId,
            priceNGN,
            commissionNGN,
            creatorEarnsNGN,
            creatorEarning: creatorEarnsNGN,
          }],
        },
      } as any,
    });

    const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
    const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: buyer.email,
        amount: Math.round(priceNGN * 100),
        currency: "NGN",
        reference,
        callback_url: `${base}/checkout/verify`,
        metadata: {
          purpose: "product_purchase",
          orderId: order.id,
          productId: product.id,
          buyerId: buyer.id,
        },
      }),
    });

    const paystackData = await paystackRes.json().catch(() => ({}));
    if (!paystackRes.ok || !paystackData?.status || !paystackData?.data?.authorization_url) {
      await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
      return NextResponse.json(
        { error: "We could not start secure checkout. Please try again or contact Support." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      status: "success",
      authorizationUrl: paystackData.data.authorization_url,
      url: paystackData.data.authorization_url,
      reference,
      orderId: order.id,
    });
  } catch {
    return NextResponse.json(
      { error: "We could not start your purchase. Please try again." },
      { status: 500 }
    );
  }
}
