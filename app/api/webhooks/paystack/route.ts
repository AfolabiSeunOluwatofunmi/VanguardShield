import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { paystackVerify, verifyWebhookSignature } from "@/lib/paystack";
export async function POST(req: Request) {
  try {
    const raw = await req.text();
    const sig = req.headers.get("x-paystack-signature") || "";
    if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    const event = JSON.parse(raw);
    if (event.event !== "charge.success") return NextResponse.json({ ok: true });
    const reference = event.data.reference;
    const verify = await paystackVerify(reference);
    if (!verify?.data || verify.data.status !== "success") return NextResponse.json({ error: "Not verified" }, { status: 400 });
    const order = await prisma.order.findUnique({ where: { paystackRef: reference }, include: { items: true } });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.status === "PAID") return NextResponse.json({ ok: true, already: true });
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: "PAID" } });
      for (const item of order.items) {
        await tx.product.update({ where: { id: item.productId }, data: { salesCount: { increment: 1 } } });
      }
      await tx.cartItem.deleteMany({ where: { userId: order.buyerId, productId: { in: order.items.map((i) => i.productId) } } });
    });
    return NextResponse.json({ ok: true });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Webhook failed" }, { status: 500 }); }
}