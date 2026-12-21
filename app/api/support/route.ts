import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FALLBACK: [string[], string][] = [
  [["upgrade","pro","premium","plan","pricing"], "To upgrade: Go to Pricing, choose PRO (NGN 20,000 per month, 50 GB storage, up to 100 products) or PREMIUM (NGN 35,000 per month, 1 TB storage, up to 1,000 products). Payment is processed securely through Paystack, and your plan is activated after payment verification."],
  [["payout","withdraw","bank","earn","commission"], "Payout: Dashboard > Payouts. Minimum NGN 10,000. Add bank account name, number and bank. Request payout, admin approves. You earn 90% of each sale, VanguardShield keeps 10%."],
  [["upload","publish","new product"], "To upload: You must be PRO or PREMIUM and email verified. Dashboard > New Product. Add title, category, price, description, cover and file. Once published, your product will appear in the Marketplace."],
  [["refund","money back","broken","missing file"], "Refund: If file missing or broken, contact support within 24 hours with order details. Refunds are not available where a product has already been successfully downloaded or viewed."],
  [["sell","creator","start selling"], "To sell: Register, verify email, upgrade to PRO, upload product, publish. Buyers pay with Paystack, you earn 90%."],
  [["download","access","purchased","bought","library","order"], "To access purchased product: Login with same account you use pay, go to My Orders. Open product from there. Please do not share your licence link, as it is linked to your account."],
  [["verify","verification","email"], "To verify email: Login, go Dashboard, click Verify / Resend Verification. Check inbox and spam for VanguardShield email, click link within 24 hours."],
  [["password","forgot","reset","login"], "Forgot password: Go to Login > Forgot Password, enter email. A reset link will be sent to your email and will expire in one hour. Please do not share this link with anyone."],
  [["paystack","payment","pay","card","transfer"], "Payments are processed through secure Paystack checkout by card, transfer, or bank. Please do not send payment directly to anyone outside VanguardShield checkout."],
  [["watermark","piracy","protect","drm","license"], "VanguardShield protect creator product with license and watermark technology. Buyer access is linked to the purchasing account. Unauthorised sharing may result in licence revocation."],
];
function getFallback(msg: string) {
  const m = msg.toLowerCase();
  for (const [keys, answer] of FALLBACK) if (keys.some(k => m.includes(k))) return answer;
  return "I can assist with: Upgrade PRO/PREMIUM, Upload Product, Payout, Refund, Access Purchased File, Email Verification, Password Reset, Paystack Payment. Ask me one, e.g. 'How do I get payout?'";
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const message = String(body.message || body.prompt || "").trim().slice(0, 2000);
  if (!message) return NextResponse.json({ error: "Message is required" }, { status: 400 });
  const apiKey = process.env.GROQ_API_KEY || "";
  if (!apiKey) return NextResponse.json({ ok: true, reply: getFallback(message), source: "fallback" });
  try {
    const history = Array.isArray(body.history) ? body.history.slice(-8).filter((h: any) => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string").map((h: any) => ({ role: h.role, content: h.content.slice(0, 1000) })) : [{ role: "user", content: message }];
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: "You are VanguardShield Support AI, available 24/7. VanguardShield is a Nigerian premium digital marketplace. Plans: FREE buyer, PRO NGN 20,000 per month with 50 GB storage and up to 100 products, PREMIUM NGN 35,000 per month with 1 TB storage and up to 1,000 products. Creator earns 90%, platform 10%. Payout minimum NGN 10,000 from Dashboard > Payouts. Upload requires PRO/PREMIUM and verified email. Payments via Paystack only. Refund within 24h only if file missing/broken. Purchased products accessed from My Orders after login. Respond in clear, professional English. Be concise, helpful, and courteous. Never ask for password, OTP, card details or secret keys. If unsure, direct user to Dashboard support ticket." },
          ...history,
        ],
        temperature: 0.5, max_tokens: 500,
      }),
    });
    clearTimeout(timeout);
    const data = await r.json().catch(() => ({}));
    const reply = data?.choices?.[0]?.message?.content || getFallback(message);
    return NextResponse.json({ ok: true, reply, source: data?.choices ? "groq" : "fallback" });
  } catch {
    return NextResponse.json({ ok: true, reply: getFallback(message), source: "fallback-error" });
  }
}


