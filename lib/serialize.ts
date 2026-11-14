export function toJSONSafe(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === "bigint") return Number(obj);
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(toJSONSafe);
  if (typeof obj === "object") {
    const out: any = {};
    for (const k of Object.keys(obj)) { out[k] = toJSONSafe(obj[k]); }
    return out;
  }
  return obj;
}
export function jsonSafe(data: any) {
  return JSON.parse(JSON.stringify(data, (k, v) => typeof v === "bigint" ? Number(v) : v));
}
