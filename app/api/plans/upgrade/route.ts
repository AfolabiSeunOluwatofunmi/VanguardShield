import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { PLANS } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaidPlan = "PRO" | "PREMIUM";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in before upgrading your plan." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const plan = String(body.plan || "").toUpperCase() as PaidPlan;

    if (plan !== "PRO" && plan !== "PREMIUM") {
      return NextResponse.json({ error: "Please select either the PRO or PREMIUM plan." }, { status: 400 });
    }

    if ((user as any).plan === plan) {
      return NextResponse.json({ error: `You are already subscribed to the ${plan} plan.` }, { status: 400 });
    }

    const secret = process.env.PAYSTACK_SECRET_KEY?.trim() || "";
    if (!secret) {
      return NextResponse.json(
        { error: "Online payment is temporarily unavailable. Please contact Support." },
        { status: 503 }
      );
    }

    const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
    const amountKobo = PLANS[plan].priceNGN * 100;

    const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify({
        email: user.email,
        amount: amountKobo,
        currency: "NGN",
        callback_url: `${base}/api/plans/verify`,
        metadata: {
          userId: user.id,
          plan,
          purpose: "plan_upgrade",
        },
      }),
    });

    const data = await paystackRes.json().catch(() => ({}));
    if (!paystackRes.ok || !data?.status || !data?.data?.authorization_url) {
      return NextResponse.json(
        { error: "We could not start secure checkout. Please try again or contact Support." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      url: data.data.authorization_url,
      reference: data.data.reference,
    });
  } catch {
    return NextResponse.json(
      { error: "We could not start your upgrade. Please try again." },
      { status: 500 }
    );
  }
}
