import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { rm } from "fs/promises";
import { join, resolve, sep, dirname } from "path";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
const JWT_SECRET = process.env.JWT_SECRET;
type JwtPayload = { creatorId: string };
type ErrorCode = "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION_ERROR" | "ACTIVE_LICENSES" | "SERVER_ERROR";
function noStore(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, no-cache, must-revalidate, private", Pragma: "no-cache", Expires: "0", "X-Content-Type-Options": "nosniff" } });
}
function err(error: string, code: ErrorCode, status: number) { return noStore({ status: "error", error, code }, status); }
function authCreator(req: Request): { ok: true; creatorId: string } | { ok: false; response: NextResponse } {
  if (!JWT_SECRET) return { ok: false, response: err("Server misconfigured.", "SERVER_ERROR", 500) };
  const h = req.headers.get("authorization");
  if (!h?.startsWith("Bearer ")) return { ok: false, response: err("Unauthorized.", "UNAUTHORIZED", 401) };
  try { const d = jwt.verify(h.slice(7), JWT_SECRET) as JwtPayload; if (!d.creatorId) return { ok: false, response: err("Invalid token payload.", "UNAUTHORIZED", 401) }; return { ok: true, creatorId: d.creatorId }; }
  catch { return { ok: false, response: err("Invalid or expired token.", "UNAUTHORIZED", 401) }; }
}
function isExternalUrl(url: string): boolean { return /^https?:\/\//i.test(url) || /^s3:\/\//i.test(url) || /^gs:\/\//i.test(url); }
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const auth = authCreator(req); if (!auth.ok) return auth.response;
  const asset = await prisma.asset.findUnique({ where: { id: params.id }, select: { id: true, creatorId: true, title: true, status: true, fileSizeBytes: true, durationSec: true, createdAt: true, _count: { select: { licenses: true } } } });
  if (!asset) return err("Asset not found.", "NOT_FOUND", 404);
  if (asset.creatorId !== auth.creatorId) return err("Forbidden.", "FORBIDDEN", 403);
  const activeLicenses = await prisma.license.count({ where: { assetId: asset.id, status: "ACTIVE", isRevoked: false } });
  return noStore({ status: "success", asset: { ...asset, fileSizeBytes: asset.fileSizeBytes.toString(), activeLicenses } }, 200);
}
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = authCreator(req); if (!auth.ok) return auth.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  if (!title) return err("title is required.", "VALIDATION_ERROR", 400);
  const asset = await prisma.asset.findUnique({ where: { id: params.id }, select: { id: true, creatorId: true } });
  if (!asset) return err("Asset not found.", "NOT_FOUND", 404);
  if (asset.creatorId !== auth.creatorId) return err("Forbidden.", "FORBIDDEN", 403);
  await prisma.asset.update({ where: { id: asset.id }, data: { title } });
  return noStore({ status: "success", message: "Title updated.", title }, 200);
}
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = authCreator(req); if (!auth.ok) return auth.response;
  const creatorId = auth.creatorId; const assetId = params.id;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || body.confirm !== "DELETE") return err('Delete not confirmed. Send body { confirm: "DELETE", title: "<exact title>" }.', "VALIDATION_ERROR", 400);
  const confirmTitle = typeof body.title === "string" ? body.title : ""; const force = body.force === true;
  const asset = await prisma.asset.findUnique({ where: { id: assetId }, select: { id: true, creatorId: true, title: true, storageUrl: true, fileSizeBytes: true, status: true } });
  if (!asset) return err("Asset not found.", "NOT_FOUND", 404);
  if (asset.creatorId !== creatorId) return err("Forbidden: you do not own this asset.", "FORBIDDEN", 403);
  if (confirmTitle !== asset.title) return err("Title does not match. Type the exact video title to confirm delete.", "VALIDATION_ERROR", 400);
  const activeLicenses = await prisma.license.count({ where: { assetId, status: "ACTIVE", isRevoked: false } });
  if (activeLicenses > 0 && !force) return noStore({ status: "error", error: `This video has ${activeLicenses} active license(s). Revoke them first, or resend with { force: true }.`, code: "ACTIVE_LICENSES" as const, activeLicenses }, 409);
  const result = await prisma.$transaction(async (tx) => {
    const sessionsDeleted = await tx.sessionLog.deleteMany({ where: { license: { assetId } } });
    const licensesDeleted = await tx.license.deleteMany({ where: { assetId } });
    await tx.asset.delete({ where: { id: assetId } });
    const creator = await tx.creator.findUnique({ where: { id: creatorId }, select: { storageUsed: true } });
    const current = creator?.storageUsed ?? BigInt(0);
    const refund = asset.fileSizeBytes > current ? current : asset.fileSizeBytes;
    await tx.creator.update({ where: { id: creatorId }, data: { storageUsed: current - refund } });
    return { sessionsDeleted: sessionsDeleted.count, licensesDeleted: licensesDeleted.count, refund };
  });
  console.log("[delete] Asset deleted:", { assetId, title: asset.title, creatorId, refund: result.refund.toString(), licensesDeleted: result.licensesDeleted, activeLicenses });
  let filesDeleted = false; let fileSkipped: string | null = null;
  if (!asset.storageUrl) fileSkipped = "no storageUrl";
  else if (isExternalUrl(asset.storageUrl)) fileSkipped = "external URL — delete in object storage manually";
  else {
    try {
      const playlistPath = resolve(join(process.cwd(), asset.storageUrl.replace(/^\//, "")));
      const assetFolder = dirname(playlistPath);
      const processedRoot = resolve(join(process.cwd(), "uploads", "processed"));
      const isAssetFolder = assetFolder.startsWith(processedRoot + sep) && assetFolder.endsWith(sep + assetId);
      if (!isAssetFolder) { console.error("[delete] Blocked unsafe folder delete:", assetFolder); fileSkipped = "blocked unsafe folder"; }
      else { await rm(assetFolder, { recursive: true, force: true }); filesDeleted = true; }
    } catch (e) { console.error("[delete] Folder cleanup failed (DB already deleted):", e); fileSkipped = "cleanup failed — check uploads/processed folder"; }
  }
  return noStore({ status: "success", message: "Video deleted. Storage refunded.", refundedBytes: result.refund.toString(), licensesDeleted: result.licensesDeleted, sessionsDeleted: result.sessionsDeleted, filesDeleted, fileSkipped }, 200);
}
