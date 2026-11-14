import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FALLBACK_ANSWERS: Record<string, string> = {
  "upgrade": "To upgrade: Go to Pricing, choose PRO (NGN 5,000/month, 50GB, sell up to 100 products) or PREMIUM (NGN 15,000/month, 1TB, sell up to 1000 products). Click Upgrade, pay with Paystack (Card / Transfer / Bank). You get PRO interface instantly after payment.",
  "payout": "Payouts: Go to Dashboard > Payouts. Minimum NGN 10,000. Add your bank (Account Number + Bank Name). Click Request Payout. Admin approves within 24-48h. You earn 90% of each sale, VanguardShield keeps 10%.",
  "upload": "To upload: You must be PRO or PREMIUM + Verified. Go to Dashboard > New Product. Title, Category, Price (min NGN 100), Description, Cover Image. Click Publish. Your product shows in Marketplace instantly.",
  "refund": "Refund: If file is missing or broken, email support within 24h. We refund 100% to your Paystack. If you already downloaded and watched, no refund.",
  "sell": "To sell: Upgrade to PRO, verify email, upload product, publish. Buyers pay with Paystack, you earn 90%. Request payout at NGN 10,000.",
};

function getFallback(msg: string) {
  const m = msg.toLowerCase();
  for (const k of Object.keys(FALLBACK_ANSWERS)) { if (m.includes(k)) return FALLBACK_ANSWERS[k]; }
  return "Welcome to VanguardShield! I can help with: Upgrade to PRO/PREMIUM, Upload Product, Payouts, Refunds, How to Sell. Ask me e.g. 'How do I upgrade?' or 'How do I get payout?'";
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const message = body.message || body.prompt || "";
    if (!message) return NextResponse.json({ error: "Message is required" }, { status: 400 });
    const apiKey = process.env.GROQ_API_KEY || "";
    if (!apiKey) {
      console.log("[AI] No GROQ_API_KEY, using fallback");
      return NextResponse.json({ ok: true, reply: getFallback(message), source: "fallback", note: "Add GROQ_API_KEY in .env to enable full AI" });
    }
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: "You are VanguardShield Support AI. Help with: VanguardShield marketplace in Nigeria. Plans: FREE 5GB buyer only, PRO 5000 NGN/month 50GB creator can sell 100 products, PREMIUM 15000 NGN/month 1TB creator can sell 1000 products. Commission: Creator earns 90%, platform 10%. Payout min 10000 NGN. Refund 24h if file missing. Paystack for payments. Be short, helpful, friendly, in simple English." },
          { role: "user", content: message }
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });
    const data = await r.json().catch(() => ({}));
    const reply = data?.choices?.[0]?.message?.content || getFallback(message);
    return NextResponse.json({ ok: true, reply, source: "groq" });
  } catch (e: any) {
    console.log("[AI ERROR]", e?.message);
    return NextResponse.json({ ok: true, reply: getFallback("help"), source: "fallback-error" });
  }
}
