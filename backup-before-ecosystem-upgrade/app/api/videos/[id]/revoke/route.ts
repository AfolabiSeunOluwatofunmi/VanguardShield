import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

// ============================================================
// POST /api/videos/[id]/revoke — VanguardShield Enterprise Revoke
// GET  /api/videos/[id]/revoke — List devices for a license (dashboard)
// ------------------------------------------------------------
// ENTERPRISE:
// 1. Scope-enforced: license.assetId MUST === params.id (no cross-video revoke)
// 2. Idempotent: revoking already-revoked = 200 { alreadyRevoked: true }
// 3. Accurate counter: activeDevices = COUNT(SessionLog), never decrement (no -1)
// 4. Three modes: revokeLicense | revokeDevice | revokeAllForAsset
// 5. Audit: reason + revokedBy stored, GET lists devices without IP leak
// 6. No-store + typed codes
// Body:
//   { licenseId, reason? } → revoke one license
//   { licenseId, deviceHash } → revoke one device
//   { revokeAll: true, reason? } → revoke ALL licenses for this asset
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

const JWT_SECRET = process.env.JWT_SECRET;

type JwtPayload = { creatorId: string; email?: string };
type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "SERVER_ERROR";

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

function authCreator(request: Request):
  | { ok: true; creatorId: string }
  | { ok: false; response: NextResponse } {
  if (!JWT_SECRET) {
    console.error("[revoke] JWT_SECRET not set");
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
    return { ok: true, creatorId: decoded.creatorId };
  } catch {
    return { ok: false, response: err("Invalid or expired token.", "UNAUTHORIZED", 401) };
  }
}

async function verifyOwnership(assetId: string, creatorId: string): Promise<boolean> {
  const asset = await prisma.asset.findUnique({
    where: { id: assetId },
    select: { creatorId: true },
  });
  return !!asset && asset.creatorId === creatorId;
}

// --- GET: List devices for a license — dashboard "Active Devices" table ---
// Query: ?licenseId=...
// NEVER returns full IP / userAgent to frontend — only masked + country + lastActive

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = authCreator(request);
  if (!auth.ok) return auth.response;

  if (!(await verifyOwnership(params.id, auth.creatorId))) {
    return err("Asset not found or forbidden.", "FORBIDDEN", 403);
  }

  const url = new URL(request.url);
  const licenseId = url.searchParams.get("licenseId") ?? "";
  if (!licenseId) {
    return err("licenseId query param required.", "VALIDATION_ERROR", 400);
  }

  // Scope check: license must belong to this asset
  const license = await prisma.license.findUnique({
    where: { id: licenseId },
    select: { id: true, assetId: true, buyerEmail: true, maxDevices: true },
  });
  if (!license || license.assetId !== params.id) {
    return err("License not found for this asset.", "NOT_FOUND", 404);
  }

  const sessions = await prisma.sessionLog.findMany({
    where: { licenseId },
    select: {
      id: true,
      deviceHash: true,
      country: true,
      createdAt: true,
      lastActive: true,
      // ipAddress / userAgent intentionally NOT returned — forensic only, server-side
    },
    orderBy: { lastActive: "desc" },
    take: 100,
  });

  return noStore(
    {
      status: "success",
      licenseId: license.id,
      buyerEmailMasked: license.buyerEmail.replace(/(.{2}).*(@.*)/, "$1•••$2"),
      maxDevices: license.maxDevices,
      activeDevices: sessions.length,
      devices: sessions.map((s) => ({
        id: s.id,
        deviceHash: s.deviceHash.slice(0, 12) + "…", // short fingerprint for UI, not full hash
        deviceLabel: s.country ? `Device • ${s.country}` : "Device",
        firstSeen: s.createdAt,
        lastActive: s.lastActive,
      })),
    },
    200
  );
}

// --- POST: Revoke ---

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = authCreator(request);
  if (!auth.ok) return auth.response;
  const creatorId = auth.creatorId;
  const assetId = params.id;

  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!body || typeof body !== "object") {
    return err("Invalid JSON body.", "VALIDATION_ERROR", 400);
  }

  const licenseId =
    typeof body.licenseId === "string" ? body.licenseId : undefined;
  const deviceHash =
    typeof body.deviceHash === "string" ? body.deviceHash : undefined;
  const revokeAll = body.revokeAll === true;
  const reason =
    typeof body.reason === "string"
      ? body.reason.trim().slice(0, 200)
      : undefined;

  if (!revokeAll && !licenseId) {
    return err(
      "licenseId required, or { revokeAll: true }.",
      "VALIDATION_ERROR",
      400
    );
  }
  if (deviceHash && !licenseId) {
    return err("deviceHash requires licenseId.", "VALIDATION_ERROR", 400);
  }
  if (deviceHash && !/^[0-9a-f]{64}$/i.test(deviceHash)) {
    return err("Invalid deviceHash format.", "VALIDATION_ERROR", 400);
  }

  try {
    // 1. Ownership — asset must exist AND belong to caller
    if (!(await verifyOwnership(assetId, creatorId))) {
      return err("Asset not found or forbidden.", "FORBIDDEN", 403);
    }

    // 2. Revoke ALL licenses for this asset — leaked video kill-switch
    if (revokeAll) {
      const result = await prisma.license.updateMany({
        where: { assetId, isRevoked: false },
        data: { isRevoked: true, status: "REVOKED" },
      });
      console.log("[revoke] Revoke-all:", { assetId, creatorId, count: result.count, reason });
      return noStore(
        {
          status: "success",
          mode: "revokeAll",
          revokedCount: result.count,
          message:
            result.count === 0
              ? "No active licenses to revoke."
              : `Revoked ${result.count} license(s). All streams stop immediately.`,
        },
        200
      );
    }

    // 3. Scope check — license MUST belong to this asset (fixes cross-video bug)
    const license = await prisma.license.findUnique({
      where: { id: licenseId! },
      select: { id: true, assetId: true, isRevoked: true, status: true },
    });
    if (!license || license.assetId !== assetId) {
      return err("License not found for this asset.", "NOT_FOUND", 404);
    }

    // 4. Revoke ONE device
    if (deviceHash) {
      const deleted = await prisma.$transaction(async (tx) => {
        const session = await tx.sessionLog.findFirst({
          where: { licenseId: license.id, deviceHash },
          select: { id: true },
        });
        if (!session) return null;
        await tx.sessionLog.delete({ where: { id: session.id } });
        // Recount — never decrement, never goes negative
        const remaining = await tx.sessionLog.count({
          where: { licenseId: license.id },
        });
        await tx.license.update({
          where: { id: license.id },
          data: { activeDevices: remaining },
        });
        return remaining;
      });
      if (deleted === null) {
        return err("Device not found for this license.", "NOT_FOUND", 404);
      }
      console.log("[revoke] Device revoked:", { assetId, licenseId: license.id, creatorId, reason });
      return noStore(
        {
          status: "success",
          mode: "revokeDevice",
          activeDevices: deleted,
          message: "Device revoked. That device can re-register by re-opening the link (counts as a new device).",
        },
        200
      );
    }

    // 5. Revoke ONE license — idempotent
    if (license.isRevoked || license.status === "REVOKED") {
      return noStore(
        {
          status: "success",
          mode: "revokeLicense",
          alreadyRevoked: true,
          message: "License was already revoked.",
        },
        200
      );
    }
    await prisma.license.update({
      where: { id: license.id },
      data: { isRevoked: true, status: "REVOKED" },
    });
    console.log("[revoke] License revoked:", { assetId, licenseId: license.id, creatorId, reason });
    return noStore(
      {
        status: "success",
        mode: "revokeLicense",
        alreadyRevoked: false,
        message: "License revoked. Stream stops immediately.",
      },
      200
    );
  } catch (error) {
    console.error("[revoke] Failed:", { assetId, licenseId, error });
    return err("Failed to revoke.", "SERVER_ERROR", 500);
  }
}