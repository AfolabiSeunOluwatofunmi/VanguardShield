export type PlanName = "FREE" | "PRO" | "PREMIUM";
export const PLANS: Record<PlanName, { totalStorageBytes: number; maxFileBytes: number; maxDevices: number; priceNGN: number; label: string; canList: boolean; boosted: boolean }> = {
  FREE: { label: "Free", totalStorageBytes: 5 * 1024 ** 3, maxFileBytes: 1 * 1024 ** 3, maxDevices: 2, priceNGN: 0, canList: false, boosted: false },
  PRO: { label: "Pro", totalStorageBytes: 500 * 1024 ** 3, maxFileBytes: 5 * 1024 ** 3, maxDevices: 5, priceNGN: 20000, canList: true, boosted: false },
  PREMIUM: { label: "Premium", totalStorageBytes: 1024 * 1024 ** 3, maxFileBytes: 5 * 1024 ** 3, maxDevices: 10, priceNGN: 35000, canList: true, boosted: true },
};
export const COMMISSION = { NGN: 0.10, USD: 0.15 };
export function getPlan(name?: string | null) {
  if (name && name in PLANS) return PLANS[name as PlanName];
  return PLANS.FREE;
}
export function formatGB(bytes: number | bigint) {
  return (Number(bytes) / 1024 ** 3).toFixed(2) + " GB";
}
export function formatBytes(bytes: number | bigint) {
  const n = Number(bytes);
  if (n === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  return (n / 1024 ** i).toFixed(i === 0 ? 0 : 2) + " " + units[i];
}