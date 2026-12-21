import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Deprecated endpoint. Configure Paystack to use /api/webhooks/paystack.
export async function POST() {
  return NextResponse.json(
    { error: "This webhook endpoint has been retired. Use /api/webhooks/paystack." },
    { status: 410 }
  );
}
