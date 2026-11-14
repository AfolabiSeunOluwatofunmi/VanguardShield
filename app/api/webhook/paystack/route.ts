import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY || "";
    const raw = await req.text();
    const sig = req.headers.get("x-paystack-signature") || "";
    if (secret && sig) {
      const hash = crypto.createHmac("sha512", secret).update(raw).digest("hex");
      if (hash !== sig) { console.log("[WEBHOOK] Invalid signature"); return NextResponse.json({ error: "Invalid signature" }, { status: 401 }); }
    }
    const event = JSON.parse(raw);
    console.log("[WEBHOOK] Event:", event.event, "Ref:", event.data?.reference);

    // 1. PLAN UPGRADE - User bought PRO or PREMIUM
    if (event.event === "charge.success") {
      const data = event.data;
      const metadata = data.metadata || {};
      const custom = data.custom_fields || [];
      const plan = (metadata.plan || metadata.custom_fields?.find((f: any) => f.variable_name === "plan")?.value || "PRO").toString().toUpperCase();
      const email = (data.customer?.email || metadata.email || "").toLowerCase();
      const amount = data.amount / 100;

      if (email && (plan === "PRO" || plan === "PREMIUM")) {
        const user = await prisma.user.findUnique({ where: { email } });
        if (user) {
          await prisma.user.update({ where: { email }, data: { plan: plan as any, isVerified: true } });
          console.log(`[WEBHOOK] Upgraded ${email} to ${plan} - Amount NGN ${amount} - AUTO, user offline OK`);
        } else {
          console.log(`[WEBHOOK] User not found for email ${email}`);
        }
      }

      // 2. PRODUCT PURCHASE - Buyer bought product
      if (metadata.type === "product_purchase" && metadata.productIds) {
        const buyer = await prisma.user.findUnique({ where: { email } });
        if (buyer) {
          const productIds = JSON.parse(metadata.productIds);
          for (const pid of productIds) {
            const prod = await prisma.product.findUnique({ where: { id: pid } });
            if (prod) {
              await prisma.order.create({ data: { buyerId: buyer.id, totalNGN: prod.priceNGN, status: "SUCCESS", currency: "NGN", paystackRef: data.reference, items: { create: [{ productId: prod.id, creatorId: prod.creatorId, priceNGN: prod.priceNGN, commissionNGN: Math.floor(prod.priceNGN * 0.1), creatorEarnsNGN: Math.floor(prod.priceNGN * 0.9) }] } } });
              await prisma.product.update({ where: { id: pid }, data: { salesCount: { increment: 1 } } });
              console.log(`[WEBHOOK] Order created for ${email} - Product ${prod.title}`);
            }
          }
        }
      }
    }
    return NextResponse.json({ ok: true, received: true });
  } catch (e: any) {
    console.log("[WEBHOOK ERROR]", e?.message);
    return NextResponse.json({ ok: false, error: e?.message }, { status: 500 });
  }
}
