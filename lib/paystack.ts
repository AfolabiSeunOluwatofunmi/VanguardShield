import crypto from "crypto";

// ============================================================
// VanguardShield — Paystack
// SECURITY: Fail closed. No silent empty secret.
// Webhook signature verified with constant-time comparison.
// ============================================================

const SECRET: string = process.env.PAYSTACK_SECRET_KEY ?? "";

if (!SECRET) {
  throw new Error(
    "FATAL: PAYSTACK_SECRET_KEY is not set in .env. Server will not start without it."
  );
}

if (!SECRET.startsWith("sk_")) {
  throw new Error(
    "FATAL: PAYSTACK_SECRET_KEY looks invalid. It must start with 'sk_' (secret key, not public key)."
  );
}

const BASE = "https://api.paystack.co";

/** 10% platform commission, as a decimal. 0.10 = 10% */
export const COMMISSION_NGN = 0.1;

export async function paystackInitialize(
  email: string,
  amountNGN: number,
  reference: string,
  callbackUrl: string
) {
  if (!email || !email.includes("@")) {
    throw new Error("Paystack: valid email is required");
  }
  if (!Number.isFinite(amountNGN) || amountNGN <= 0) {
    throw new Error("Paystack: amount must be greater than 0");
  }
  if (!reference) {
    throw new Error("Paystack: reference is required");
  }

  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: Math.round(amountNGN * 100),
      reference,
      callback_url: callbackUrl,
      currency: "NGN",
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.status) {
    throw new Error(data?.message || `Paystack initialize failed (${res.status})`);
  }

  return data.data as { authorization_url: string; reference: string };
}

export async function paystackVerify(reference: string) {
  if (!reference) {
    throw new Error("Paystack: reference is required");
  }

  const res = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${SECRET}` },
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error(`Paystack verify failed (${res.status})`);
  }
  return data;
}

export function verifyWebhookSignature(body: string, signature: string) {
  if (!body || !signature) return false;

  const expected = crypto
    .createHmac("sha512", SECRET)
    .update(body)
    .digest();

  const received = Buffer.from(signature, "hex");

  // Constant-time comparison — prevents timing attacks.
  // Length must match first, otherwise timingSafeEqual throws.
  if (received.length !== expected.length) return false;

  return crypto.timingSafeEqual(expected, received);
}
