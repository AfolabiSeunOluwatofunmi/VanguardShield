import crypto from "crypto";
const SECRET = process.env.PAYSTACK_SECRET_KEY || "";
const BASE = "https://api.paystack.co";

export async function paystackInitialize(email: string, amountNGN: number, reference: string, callbackUrl: string) {
  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, amount: Math.round(amountNGN * 100), reference, callback_url: callbackUrl, currency: "NGN" }),
  });
  const data = await res.json();
  if (!data.status) throw new Error(data.message || "Paystack initialize failed");
  return data.data as { authorization_url: string; reference: string };
}

export async function paystackVerify(reference: string) {
  const res = await fetch(`${BASE}/transaction/verify/${reference}`, {
    headers: { Authorization: `Bearer ${SECRET}` },
  });
  const data = await res.json();
  return data;
}

export function verifyWebhookSignature(body: string, signature: string) {
  const hash = crypto.createHmac("sha512", SECRET).update(body).digest("hex");
  return hash === signature;
}
export const COMMISSION_NGN = 0.10;