import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { PLANS } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaidPlan = "PRO" | "PREMIUM";

function redirect(req: Request, path: string) {
  return NextResponse.redirect(new URL(path, new URL(req.url).origin));
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const reference = url.searchParams.get("reference") || url.searchParams.get("trxref") || "";
    const user = await getCurrentUser();

    if (!user) return redirect(req, "/login?next=/pricing");
    if (!reference) return redirect(req, "/pricing?error=missing_reference");

    const secret = process.env.PAYSTACK_SECRET_KEY?.trim() || "";
    if (!secret) return redirect(req, "/pricing?error=payment_unavailable");

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secret}` },
        cache: "no-store",
      }
    );

    const data = await verifyRes.json().catch(() => ({}));
    const transaction = data?.data;

    if (!verifyRes.ok || !data?.status || transaction?.status !== "success") {
      return redirect(req, "/pricing?error=payment_not_verified");
    }

    let metadata = transaction.metadata || {};
    if (typeof metadata === "string") {
      try { metadata = JSON.parse(metadata); } catch { metadata = {}; }
    }

    const plan = String(metadata.plan || "").toUpperCase() as PaidPlan;
    const expectedAmountKobo =
      plan === "PRO" || plan === "PREMIUM" ? PLANS[plan].priceNGN * 100 : 0;

    const isValid =
      (plan === "PRO" || plan === "PREMIUM") &&
      metadata.purpose === "plan_upgrade" &&
      String(metadata.userId || "") === String(user.id) &&
      Number(transaction.amount) === expectedAmountKobo &&
      String(transaction.currency || "").toUpperCase() === "NGN" &&
      String(transaction.customer?.email || "").toLowerCase() === String(user.email).toLowerCase() &&
      String(transaction.reference || "") === reference;

    if (!isValid) {
      return redirect(req, "/pricing?error=payment_mismatch");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { plan } as any,
    });

    return redirect(req, "/dashboard?upgraded=1");
  } catch {
    return redirect(req, "/pricing?error=verification_failed");
  }
}
