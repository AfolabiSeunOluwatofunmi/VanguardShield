import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PLANS } from "@/lib/plans";
import { paystackVerify, verifyWebhookSignature } from "@/lib/paystack";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaidPlan = "PRO" | "PREMIUM";

function parseMetadata(value: unknown): Record<string, any> {
  if (!value) return {};
  if (typeof value === "object") return value as Record<string, any>;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export async function POST(req: Request) {
  try {
    const raw = await req.text();
    const signature = req.headers.get("x-paystack-signature") || "";

    if (!verifyWebhookSignature(raw, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(raw);
    if (event.event !== "charge.success") {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const reference = String(event.data?.reference || "");
    if (!reference) {
      return NextResponse.json({ error: "Missing reference" }, { status: 400 });
    }

    const verified = await paystackVerify(reference);
    const transaction = verified?.data;

    if (!verified?.status || transaction?.status !== "success") {
      return NextResponse.json({ error: "Transaction not verified" }, { status: 400 });
    }

    if (String(transaction.reference || "") !== reference) {
      return NextResponse.json({ error: "Reference mismatch" }, { status: 400 });
    }

    const metadata = parseMetadata(transaction.metadata);
    const amountKobo = Number(transaction.amount);
    const currency = String(transaction.currency || "").toUpperCase();
    const customerEmail = String(transaction.customer?.email || "").toLowerCase();

    if (currency !== "NGN" || !Number.isFinite(amountKobo)) {
      return NextResponse.json({ error: "Invalid transaction currency or amount" }, { status: 400 });
    }

    // Plan upgrade: only when explicitly created for that purpose.
    if (metadata.purpose === "plan_upgrade") {
      const plan = String(metadata.plan || "").toUpperCase() as PaidPlan;
      const userId = String(metadata.userId || "");

      if ((plan !== "PRO" && plan !== "PREMIUM") || !userId) {
        return NextResponse.json({ error: "Invalid plan upgrade metadata" }, { status: 400 });
      }

      const expectedKobo = PLANS[plan].priceNGN * 100;
      if (amountKobo !== expectedKobo) {
        return NextResponse.json({ error: "Plan amount mismatch" }, { status: 400 });
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.email.toLowerCase() !== customerEmail) {
        return NextResponse.json({ error: "Plan buyer mismatch" }, { status: 400 });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { plan } as any,
      });

      return NextResponse.json({ ok: true, type: "plan_upgrade", plan });
    }

    // Product purchase: an order must already exist for this reference.
    const order = await prisma.order.findUnique({
      where: { paystackRef: reference },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (metadata.orderId && String(metadata.orderId) !== String(order.id)) {
      return NextResponse.json({ error: "Order metadata mismatch" }, { status: 400 });
    }

    if (metadata.buyerId && String(metadata.buyerId) !== String(order.buyerId)) {
      return NextResponse.json({ error: "Buyer metadata mismatch" }, { status: 400 });
    }

    const expectedKobo = Math.round(Number(order.totalNGN) * 100);
    if (amountKobo !== expectedKobo) {
      return NextResponse.json({ error: "Order amount mismatch" }, { status: 400 });
    }

    const buyer = await prisma.user.findUnique({ where: { id: order.buyerId } });
    if (!buyer || buyer.email.toLowerCase() !== customerEmail) {
      return NextResponse.json({ error: "Order buyer mismatch" }, { status: 400 });
    }

    if (order.status === "PAID") {
      return NextResponse.json({ ok: true, alreadyProcessed: true });
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "PAID" },
      });

      // Another webhook or verification request processed it first.
      if (updated.count !== 1) return;

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { salesCount: { increment: 1 } },
        });
      }

      await tx.cartItem.deleteMany({
        where: {
          userId: order.buyerId,
          productId: { in: order.items.map((item) => item.productId) },
        },
      });
    });

    return NextResponse.json({ ok: true, type: "product_purchase" });
  } catch (error) {
    console.error("[PAYSTACK WEBHOOK ERROR]", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
