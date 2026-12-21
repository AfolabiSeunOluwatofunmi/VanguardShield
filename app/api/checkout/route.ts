import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

    const items = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { product: true },
    });

    if (items.length === 0) {
      return NextResponse.json({ error: "Cart is empty — add a product first. Note: you cannot buy your own product." }, { status: 400 });
    }

    // Block buying your own products
    const own = items.find(i => i.product.creatorId === user.id);
    if (own) {
      return NextResponse.json({ error: "Cart contains your own product. Remove it and login as a buyer to test." }, { status: 400 });
    }

    const total = items.reduce((s, i) => s + Number(i.product.priceNGN), 0);
    if (total <= 0) return NextResponse.json({ error: "Invalid total" }, { status: 400 });

    // If no Paystack key, return clear message instead of silent 400
    if (!process.env.PAYSTACK_SECRET_KEY) {
      return NextResponse.json({ error: "Paystack key missing in .env — add PAYSTACK_SECRET_KEY to enable real payment" }, { status: 400 });
    }

    const order = await prisma.order.create({
      data: {
        buyerId: user.id,
        totalNGN: total,
        status: "PENDING",
        items: {
          create: items.map(i => {
            const price = Number(i.product.priceNGN);
            const commissionNGN = Math.round(price * 0.1);
            const creatorEarnsNGN = price - commissionNGN;
            return {
              productId: i.productId,
              creatorId: i.product.creatorId,
              priceNGN: price,
              commissionNGN,
              creatorEarnsNGN,
              creatorEarning: creatorEarnsNGN,
            };
          }),
        },
      },
    });

    const init = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(total * 100), currency: "NGN",
        callback_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/checkout/success?orderId=${order.id}`,
        metadata: { purpose: "product_purchase", orderId: order.id, buyerId: user.id },
      }),
    });
    const pay = await init.json();
    if (!pay.status) return NextResponse.json({ error: pay.message || "Paystack init failed" }, { status: 400 });

    await prisma.order.update({ where: { id: order.id }, data: { paystackRef: pay.data.reference } });

    // Return BOTH field names so Cart page never fails
    return NextResponse.json({ ok: true, url: pay.data.authorization_url, authorizationUrl: pay.data.authorization_url, orderId: order.id });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Checkout failed" }, { status: 500 });
  }
}

