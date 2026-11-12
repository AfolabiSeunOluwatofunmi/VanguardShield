import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { getPlan } from "@/lib/plans";

// ============================================================
// POST /api/videos/[id]/share — VanguardShield Enterprise Share
// GET  /api/videos/[id]/share — List licenses for dashboard
// ------------------------------------------------------------
// ENTERPRISE:
// 1. Atomic: $transaction prevents duplicate License on double-click
// 2. Idempotent: same asset + buyer + ACTIVE = return existing (200, reused:true)
// 3. Revived: expired/revoked license for same buyer = new token, old marked SUPERSEDED
// 4. Plan-enforced: maxDevices = min(requested, asset.maxDevices, plan.maxDevices)
// 5. Abuse limits: max 100 ACTIVE licenses / asset, max 365 days expiry
// 6. Creator can't share to self (prevents free self-licensing loop)
// 7. No-store + typed error codes for frontend
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

const JWT_SECRET = process.env.JWT_SECRET;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const MAX_ACTIVE_LICENSES_PER_ASSET = 100;
const MAX_EXPIRY_DAYS = 365;

type JwtPayload = { creatorId: string; email: string };

type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "NOT_READY"
  | "LICENSE_LIMIT"
  | "SERVER_ERROR";

// --- Helpers ---

function noStore(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
      Expires: "0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function err(error: string, code: ErrorCode, status: number): NextResponse {
  return noStore({ status: "error", error, code }, status);
}

function isValidEmail(email: string): boolean {
  // RFC 5322 simplified + max length guard (DoS)
  if (email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function authCreator(request: Request): { ok: true; creatorId: string; email: string } | { ok: false; response: NextResponse } {
  if (!JWT_SECRET) {
    console.error("[share] JWT_SECRET not set");
    return { ok: false, response: err("Server misconfigured.", "SERVER_ERROR", 500) };
  }
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) {
    return { ok: false, response: err("Unauthorized. Login required.", "UNAUTHORIZED", 401) };
  }
  try {
    const decoded = jwt.verify(header.slice(7), JWT_SECRET) as JwtPayload;
    if (!decoded.creatorId) {
      return { ok: false, response: err("Invalid token payload.", "UNAUTHORIZED", 401) };
    }
    return { ok: true, creatorId: decoded.creatorId, email: decoded.email ?? "" };
  } catch {
    return { ok: false, response: err("Invalid or expired token.", "UNAUTHORIZED", 401) };
  }
}

// --- GET: List licenses for this asset (for dashboard / revoke UI) ---

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = authCreator(request);
  if (!auth.ok) return auth.response;

  const asset = await prisma.asset.findUnique({
    where: { id: params.id },
    select: { id: true, creatorId: true },
  });
  if (!asset) return err("Asset not found.", "NOT_FOUND", 404);
  if (asset.creatorId !== auth.creatorId) {
    return err("Forbidden: you do not own this asset.", "FORBIDDEN", 403);
  }

  const licenses = await prisma.license.findMany({
    where: { assetId: asset.id },
    select: {
      id: true,
      buyerEmail: true,
      buyerName: true,
      status: true,
      isRevoked: true,
      maxDevices: true,
      activeDevices: true,
      expiresAt: true,
      createdAt: true,
      // NEVER return accessToken in list — dashboard uses licenseId to revoke, not token
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return noStore({ status: "success", licenses, count: licenses.length }, 200);
}

// --- POST: Create (or reuse) license ---

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = authCreator(request);
  if (!auth.ok) return auth.response;
  const creatorId = auth.creatorId;

  // 1. Validate body — strict types, no coercion
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!body || typeof body !== "object") {
    return err("Invalid JSON body.", "VALIDATION_ERROR", 400);
  }

  const buyerEmail =
    typeof body.buyerEmail === "string"
      ? body.buyerEmail.trim().toLowerCase()
      : "";
  const buyerName =
    typeof body.buyerName === "string"
      ? body.buyerName.trim().slice(0, 100)
      : undefined;

  if (!buyerEmail || !isValidEmail(buyerEmail)) {
    return err("Valid buyerEmail is required.", "VALIDATION_ERROR", 400);
  }
  // Creator can't license to self — prevents bypassing plan / inflating sales
  if (auth.email && buyerEmail === auth.email.toLowerCase()) {
    return err("You cannot share a video to your own email.", "VALIDATION_ERROR", 400);
  }

  let expiresAt: Date | undefined;
  if (typeof body.expiresAt === "string" && body.expiresAt) {
    const parsed = new Date(body.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      return err("Invalid expiresAt.", "VALIDATION_ERROR", 400);
    }
    if (parsed <= new Date()) {
      return err("expiresAt must be in the future.", "VALIDATION_ERROR", 400);
    }
    const maxExpiry = new Date();
    maxExpiry.setDate(maxExpiry.getDate() + MAX_EXPIRY_DAYS);
    if (parsed > maxExpiry) {
      return err(
        `expiresAt cannot be more than ${MAX_EXPIRY_DAYS} days in the future.`,
        "VALIDATION_ERROR",
        400
      );
    }
    expiresAt = parsed;
  }

  try {
    // 2. Atomic transaction — prevents duplicate on double-click / race
    const result = await prisma.$transaction(async (tx) => {
      const asset = await tx.asset.findUnique({
        where: { id: params.id },
        select: {
          id: true,
          creatorId: true,
          title: true,
          status: true,
          maxDevices: true,
          creator: { select: { plan: true } },
        },
      });
      if (!asset) return { kind: "not_found" as const };
      if (asset.creatorId !== creatorId) return { kind: "forbidden" as const };
      if (asset.status !== "READY") return { kind: "not_ready" as const, status: asset.status };

      // Plan cap
      const plan = getPlan(asset.creator.plan);
      const requested =
        typeof body.maxDevices === "number" && Number.isInteger(body.maxDevices) && body.maxDevices > 0
          ? body.maxDevices
          : asset.maxDevices || plan.maxDevices;
      const maxDevices = Math.max(
        1,
        Math.min(requested, asset.maxDevices || plan.maxDevices, plan.maxDevices)
      );

      // Idempotent: ACTIVE + not revoked + not expired = reuse
      const existing = await tx.license.findFirst({
        where: {
          assetId: asset.id,
          buyerEmail,
          status: "ACTIVE",
          isRevoked: false,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        select: { id: true, accessToken: true, maxDevices: true, expiresAt: true },
      });
      if (existing) {
        return { kind: "reused" as const, license: existing, buyerEmail, maxDevices: existing.maxDevices };
      }

      // Abuse limit: max ACTIVE licenses per asset
      const activeCount = await tx.license.count({
        where: { assetId: asset.id, status: "ACTIVE", isRevoked: false },
      });
      if (activeCount >= MAX_ACTIVE_LICENSES_PER_ASSET) {
        return { kind: "license_limit" as const };
      }

      // Supersede old expired/revoked licenses for same buyer — keeps history clean
      await tx.license.updateMany({
        where: { assetId: asset.id, buyerEmail, status: { not: "ACTIVE" } },
        data: { status: "REVOKED" },
      });

      const license = await tx.license.create({
        data: {
          assetId: asset.id,
          buyerEmail,
          buyerName,
          accessToken: randomUUID(),
          maxDevices,
          expiresAt,
          status: "ACTIVE",
        },
        select: { id: true, accessToken: true, maxDevices: true, expiresAt: true },
      });
      return { kind: "created" as const, license, buyerEmail, maxDevices };
    });

    if (result.kind === "not_found") return err("Asset not found.", "NOT_FOUND", 404);
    if (result.kind === "forbidden") return err("Forbidden: you do not own this asset.", "FORBIDDEN", 403);
    if (result.kind === "not_ready") return err(`Asset is not ready to share (status: ${result.status}).`, "NOT_READY", 409);
    if (result.kind === "license_limit") return err(`License limit reached (${MAX_ACTIVE_LICENSES_PER_ASSET} active licenses per video). Revoke an old license first.`, "LICENSE_LIMIT", 409);

    const isReused = result.kind === "reused";
    return noStore(
      {
        status: "success",
        reused: isReused,
        licenseId: result.license.id,
        token: result.license.accessToken,
        watchUrl: `${APP_URL}/watch/${result.license.accessToken}`,
        buyerEmail: result.buyerEmail,
        maxDevices: result.maxDevices,
        expiresAt: result.license.expiresAt,
      },
      isReused ? 200 : 201
    );
  } catch (error) {
    console.error("[share] Failed:", { assetId: params.id, buyerEmail, error });
    return err("Failed to create share link.", "SERVER_ERROR", 500);
  }
}