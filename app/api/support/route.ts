import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const SYSTEM = `You are VanguardShield Support AI. VanguardShield is a premium digital marketplace in Nigeria. Rules: Reply in 2-4 short sentences, friendly, clear. Plans: FREE (5GB, cannot list), PRO (NGN 20,000/month, 500GB, can list, can run Ads), PREMIUM (NGN 35,000/month, 1TB, boosted, featured badge). Commission: 10% NGN / 15% USD. Creator keeps 90% NGN / 85% USD. Payouts: Minimum NGN 10,000, to Nigerian bank, 2-5 days. Verify email: User must click link in email / Verify Now button on Dashboard. Forgot password: Use /forgot-password, get link, reset, login with new password. Refund: If buyer did not receive file, tell them to check Dashboard > My Orders, or Support will refund within 24h. Never repeat same greeting. Always answer actual question. Never say you are Meta AI or ChatGPT. You are VanguardShield Support AI.`;
export async function POST(req: Request) {
  try {
    const { message, email } = await req.json();
    if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });
    const key = process.env.GROQ_API_KEY || "";
    let reply = ""; let usedAI = false;
    if (key && key.startsWith("gsk_")) {
      try {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages: [{ role: "system", content: SYSTEM }, { role: "user", content: message }], temperature: 0.7, max_tokens: 400 }) });
        const data = await groqRes.json();
        reply = data?.choices?.[0]?.message?.content || "";
        if (reply) usedAI = true;
      } catch (e: any) { console.log("[SUPPORT] Groq failed:", e?.message); }
    }
    if (!reply) {
      const m = message.toLowerCase();
      if (m.includes("not receive") || m.includes("did not receive") || m.includes("bought") || m.includes("download")) reply = `Sorry about that. Please check Dashboard > My Orders > Downloads - your file should be there instantly after payment. If it is still missing, tell me your email and product name and I will create a refund / delivery ticket. What is the product name?`;
      else if (m.includes("refund")) reply = `I can help with a refund. If you paid but did not receive the file, we refund within 24 hours. Please tell me your email, product name, and amount paid.`;
      else if (m.includes("upgrade") || m.includes("pro") || m.includes("premium") || m.includes("pricing")) reply = `To sell, you need Pro (NGN 20,000/month) or Premium (NGN 35,000/month). Free cannot list. Go to Pricing > Upgrade to Pro, pay with Paystack, and your plan upgrades instantly. Do you want Pro or Premium?`;
      else if (m.includes("login") || m.includes("password") || m.includes("logout")) reply = `To logout: Click your name in top bar > Click Logout. To login: Use email + password, or use Forgot Password to reset. What error do you see?`;
      else if (m.includes("payout") || m.includes("bank") || m.includes("withdraw")) reply = `Payouts: Minimum NGN 10,000, to your Nigerian bank, paid in 2-5 days. Your Available Balance is on Dashboard. Have you reached NGN 10,000 yet?`;
      else if (m.includes("upload") || m.includes("list")) reply = `To upload: Go to Dashboard > + New Product, fill title, price, and upload file. Note: You must be on Pro/Premium and email must be verified to list. What error do you see?`;
      else if (m.includes("verify") || m.includes("email")) reply = `To verify: Go to Dashboard, click Verify Now in the yellow banner. It will mark you verified instantly. Did you click Verify Now yet?`;
      else reply = `Got it - "${message}". Can you tell me more? Is this about purchase, selling, login, payout, or upgrade?`;
    }
    return NextResponse.json({ reply, usedAI, debug: usedAI ? "GROQ_WORKING" : "GROQ_FALLBACK" });
  } catch (e: any) { return NextResponse.json({ reply: "Sorry, connection issue. Try again.", error: e?.message }, { status: 500 }); }
}
