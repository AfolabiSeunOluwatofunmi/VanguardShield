import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { paystackInitialize } from "@/lib/paystack";
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
    const { productIds } = await req.json().catch(() => ({ productIds: null }));
    let items: any[] = [];
    if (productIds?.length) {
      const products = await prisma.product.findMany({ where: { id: { in: productIds }, status: "PUBLISHED" } });
      items = products.map((p) => ({ productId: p.id, product: p }));
    } else {
      items = await prisma.cartItem.findMany({ where: { userId: user.id }, include: { product: true } });
    }
    if (!items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    for (const it of items) {
      if (it.product.creatorId === user.id) return NextResponse.json({ error: "Cannot buy your own product" }, { status: 400 });
      const owned = await prisma.orderItem.findFirst({ where: { productId: it.productId, order: { buyerId: user.id, status: "PAID" } } });
      if (owned) return NextResponse.json({ error: `You already own ${it.product.title}` }, { status: 400 });
    }
    const total = items.reduce((s, it) => s + it.product.priceNGN, 0);
    const reference = `VS-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const order = await prisma.order.create({ data: { buyerId: user.id, totalNGN: total, status: "PENDING", paystackRef: reference } });
    await prisma.orderItem.createMany({
      data: items.map((it) => ({
        orderId: order.id,
        productId: it.productId,
        creatorId: it.product.creatorId,
        priceNGN: it.product.priceNGN,
        commissionNGN: Math.round(it.product.priceNGN * 0.10),
        creatorEarnsNGN: it.product.priceNGN - Math.round(it.product.priceNGN * 0.10),
      })),
    });
    const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const init = await paystackInitialize(user.email, total, reference, `${base}/checkout/success?reference=${reference}`);
    return NextResponse.json({ ok: true, orderId: order.id, authorizationUrl: init.authorization_url, reference });
  } catch (e: any) { console.error(e); return NextResponse.json({ error: e.message || "Checkout failed" }, { status: 500 }); }
}