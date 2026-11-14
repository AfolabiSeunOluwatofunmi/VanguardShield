// lib/plans.ts - SINGLE SOURCE OF TRUTH - Do not change limits anywhere else
export type PlanName = "FREE" | "PRO" | "PREMIUM";

export const PLANS = {
  FREE: {
    name: "FREE",
    priceNGN: 0,
    priceLabel: "NGN 0",
    storageGB: 5,
    storageBytes: 5 * 1024 * 1024 * 1024,
    storageLabel: "5 GB Storage",
    canList: false,
    canRunAds: false,
    maxProducts: 0,
    maxDevices: 1,
    commissionPercent: 0,
    features: ["5 GB Storage", "Browse & Buy", "Watch Purchased Videos", "Basic Support"],
    cta: "Current Plan",
  },
  PRO: {
    name: "PRO",
    priceNGN: 20000,
    priceLabel: "NGN 20,000 / month",
    storageGB: 50,
    storageBytes: 50 * 1024 * 1024 * 1024,
    storageLabel: "50 GB Storage",
    canList: true,
    canRunAds: true,
    maxProducts: 100,
    maxDevices: 2,
    commissionPercent: 10,
    features: ["50 GB Storage", "List & Sell Products", "Run Ads", "90% Earnings (10% Fee)", "Payouts from NGN 10,000", "Priority Support"],
    cta: "Upgrade to Pro",
  },
  PREMIUM: {
    name: "PREMIUM",
    priceNGN: 35000,
    priceLabel: "NGN 35,000 / month",
    storageGB: 1000,
    storageBytes: 1000 * 1024 * 1024 * 1024,
    storageLabel: "1 TB (1000 GB) Storage",
    canList: true,
    canRunAds: true,
    maxProducts: 1000,
    maxDevices: 5,
    commissionPercent: 10,
    features: ["1 TB Storage", "List & Sell Products", "Featured Badge + Boosted", "Run Ads + Boosted", "90% Earnings (10% Fee)", "Payouts from NGN 10,000", "24/7 VIP Support"],
    cta: "Upgrade to Premium",
  },
} as const;

export function getPlan(plan: string): (typeof PLANS)[PlanName] {
  if (plan === "PRO") return PLANS.PRO;
  if (plan === "PREMIUM") return PLANS.PREMIUM;
  return PLANS.FREE;
}

export function formatStorage(bytes: number | bigint): string {
  const b = Number(bytes);
  if (b >= 1000 * 1024 * 1024 * 1024) return `${(b / (1000 * 1024 * 1024 * 1024)).toFixed(1)} TB`;
  if (b >= 1024 * 1024 * 1024) return `${(b / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${b} Bytes`;
}

export function storagePercentUsed(usedBytes: number | bigint, plan: string): number {
  const limit = getPlan(plan).storageBytes;
  if (limit === 0) return 0;
  return Math.min(100, Math.round((Number(usedBytes) / limit) * 100));
}