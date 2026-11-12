import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createHash } from "crypto";

// ============================================================
// GET /api/watch/[token] — VanguardShield Secure Watch Resolver
// Enterprise: License validation + Device enforcement +
// Forensic session logging + Zero storageUrl exposure.
// ------------------------------------------------------------
// SECURITY MODEL:
// 1. Token = License.accessToken (UUID, un-guessable)
// 2. NEVER returns storageUrl / file path / raw MP4
// 3. Player must use /api/videos/stream?token=... (Range + auth)
// 4. Device = SHA-256(userAgent + ip + accept-language)
// 5. maxDevices enforced via SessionLog, not just License counter
// 6. Response is no-store — never cached by CDN / browser
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// --- Types ---
type WatchError = {
  status: "error";
  error: string;
  code: "INVALID_TOKEN" | "REVOKED" | "EXPIRED" | "NOT_AVAILABLE" | "DEVICE_LIMIT" | "SERVER_ERROR";
};

// --- Helpers ---

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidTokenFormat(token: string): boolean {
  return UUID_RE.test(token);
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}

function getDeviceHash(request: Request, ip: string): string {
  const userAgent = request.headers.get("user-agent") ?? "";
  const acceptLanguage = request.headers.get("accept-language") ?? "";
  // Stable per device + browser. Not PII — one-way hash.
  return createHash("sha256")
    .update(`${userAgent}|${acceptLanguage}|${ip}`)
    .digest("hex");
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "••••@••••";
  const visible = local.slice(0, 2);
  return `${visible}•••@${domain}`;
}

function noStoreJson(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
      Expires: "0",
      // Prevent embedding in other sites (clickjacking / leeching)
      "X-Frame-Options": "SAMEORIGIN",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function errorResponse(
  message: string,
  code: WatchError["code"],
  status: number
): NextResponse {
  const body: WatchError = { status: "error", error: message, code };
  return noStoreJson(body, status);
}

// --- Handler ---

export async function GET(
  request: Request,
  { params }: { params: { token: string } }
) {
  const token = params.token?.trim() ?? "";

  // 1. Format check first — avoids DB hit on garbage / brute force
  if (!token || !isValidTokenFormat(token)) {
    return errorResponse("Invalid or revoked token.", "INVALID_TOKEN", 403);
  }

  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") ?? "unknown";
  const deviceHash = getDeviceHash(request, ip);

  try {
    // 2. Load license + asset (minimal fields only)
    const license = await prisma.license.findUnique({
      where: { accessToken: token },
      select: {
        id: true,
        buyerEmail: true,
        status: true,
        isRevoked: true,
        expiresAt: true,
        maxDevices: true,
        activeDevices: true,
        asset: {
          select: {
            id: true,
            title: true,
            status: true,
            maxDevices: true,
            durationSec: true,
            isWatermarked: true,
          },
        },
      },
    });

    if (!license) {
      return errorResponse("Invalid or revoked token.", "INVALID_TOKEN", 403);
    }

    // 3. Revoked — check BOTH fields (kept in sync by share/revoke API)
    if (license.isRevoked || license.status === "REVOKED") {
      return errorResponse("This link has been revoked by the creator.", "REVOKED", 403);
    }

    // 4. Expired
    if (license.expiresAt && license.expiresAt < new Date()) {
      return errorResponse("This link has expired.", "EXPIRED", 403);
    }

    // 5. Asset availability
    // PROCESSING = uploaded but not yet ready, allow preview metadata but no stream
    // READY = playable. Anything else = blocked.
    const isPlayable =
      license.asset.status === "READY" || license.asset.status === "PROCESSING";
    if (!isPlayable) {
      return errorResponse("This video is not available.", "NOT_AVAILABLE", 403);
    }

    // 6. Device enforcement — authoritative source is SessionLog
    const effectiveMaxDevices = Math.max(
      1,
      license.maxDevices || license.asset.maxDevices || 2
    );

    const existingSession = await prisma.sessionLog.findFirst({
      where: { licenseId: license.id, deviceHash },
      select: { id: true },
    });

    if (!existingSession) {
      const distinctDevices = await prisma.sessionLog.count({
        where: { licenseId: license.id },
      });

      if (distinctDevices >= effectiveMaxDevices) {
        return errorResponse(
          `Device limit reached. This link allows ${effectiveMaxDevices} device(s). Contact the creator to revoke an old device.`,
          "DEVICE_LIMIT",
          403
        );
      }

      // 7. Forensic log — first time this device uses this license
      // Non-blocking for UX: if log fails, still allow watch, but log error
      try {
        await prisma.sessionLog.create({
          data: {
            licenseId: license.id,
            ipAddress: ip,
            userAgent: userAgent.slice(0, 500),
            deviceHash,
            country: request.headers.get("x-vercel-ip-country") ?? undefined,
          },
        });

        // Keep activeDevices in sync (denormalized counter for dashboard)
        if (distinctDevices + 1 !== license.activeDevices) {
          await prisma.license.update({
            where: { id: license.id },
            data: { activeDevices: distinctDevices + 1 },
          });
        }
      } catch (logError) {
        console.error("[watch] SessionLog failed (non-fatal):", logError);
      }
    }

    // 8. Success — safe metadata ONLY
    return noStoreJson(
      {
        status: "success",
        asset: {
          id: license.asset.id,
          title: license.asset.title,
          status: license.asset.status,
          durationSec: license.asset.durationSec,
          isWatermarked: license.asset.isWatermarked,
        },
        streamUrl: `/api/videos/stream?token=${token}`,
        buyerEmailMasked: maskEmail(license.buyerEmail),
        maxDevices: effectiveMaxDevices,
        activeDevices: license.activeDevices,
        // Frontend uses this to show "Your device is registered"
        deviceRegistered: true,
      },
      200
    );
  } catch (error) {
    console.error("[watch] Failed:", {
      tokenPrefix: token.slice(0, 8),
      ip,
      error,
    });
    return errorResponse("Failed to load video. Please try again.", "SERVER_ERROR", 500);
  }
}