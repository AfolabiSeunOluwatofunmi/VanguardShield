import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createHash } from "crypto";
import { createReadStream, stat } from "fs";
import { join, resolve, sep } from "path";
import { Readable } from "stream";

// ============================================================
// GET /api/videos/stream?token=... — VanguardShield Secure Stream
// Enterprise: Zero-RAM streaming + Path-traversal proof +
// License re-validation + Device binding + Range + HEAD
// ------------------------------------------------------------
// SECURITY MODEL:
// 1. Token re-validated on EVERY request (not just watch page)
// 2. Device must be registered via /api/watch/[token] first
// 3. File served via Node ReadStream — 1MB chunks, never full file in RAM
// 4. storageUrl resolved + verified to stay inside /uploads/
// 5. No redirect, no storageUrl leak, no Content-Disposition: attachment
// 6. no-store — browser / CDN must not cache video bytes
// DEV ONLY: Local disk. Production (Step C) swaps this for S3
// signed URL / CloudFront signed URL — same auth logic.
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// --- Constants ---
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHUNK_SIZE = 1024 * 1024; // 1MB — smooth seek, low memory
const MAX_RANGE_SIZE = 8 * 1024 * 1024; // 8MB — prevents one request draining server

// --- Helpers ---

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return request.headers.get("x-real-ip")?.trim() ?? "unknown";
}

function getDeviceHash(request: Request, ip: string): string {
  const ua = request.headers.get("user-agent") ?? "";
  const lang = request.headers.get("accept-language") ?? "";
  return createHash("sha256")
    .update(`${ua}|${lang}|${ip}`)
    .digest("hex");
}

function secureHeaders(): Headers {
  return new Headers({
    "Accept-Ranges": "bytes",
    "Content-Type": "video/mp4",
    "Cache-Control": "no-store, no-cache, must-revalidate, private",
    Pragma: "no-cache",
    Expires: "0",
    // Inline = play in player. Never attachment (which = download).
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    // Allow player on same origin only
    "Cross-Origin-Resource-Policy": "same-origin",
  });
}

function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json(
    { status: "error", error: message },
    { status, headers: secureHeaders() }
  );
}

/**
 * Resolve storageUrl to absolute path, PROOF against traversal.
 * storageUrl must be like /uploads/original/<uuid>/original.mp4
 * Any ../, absolute path, or escape outside uploads/ = rejected.
 */
function resolveUploadPath(storageUrl: string): string | null {
  if (!storageUrl.startsWith("/uploads/")) return null;
  if (storageUrl.includes("..") || storageUrl.includes("\\")) return null;
  // Only allow safe chars: letters, numbers, / . - _
  if (!/^\/uploads\/[A-Za-z0-9._\/-]+$/.test(storageUrl)) return null;

  const uploadsRoot = resolve(join(process.cwd(), "uploads"));
  const resolved = resolve(join(process.cwd(), storageUrl.replace(/^\//, "")));

  // Must stay inside uploads/ — this is the traversal proof
  if (resolved !== uploadsRoot && !resolved.startsWith(uploadsRoot + sep)) {
    return null;
  }
  return resolved;
}

function parseRange(
  range: string,
  fileSize: number
): { start: number; end: number } | null {
  const match = /^bytes=(\d+)-(\d*)$/.exec(range.trim());
  if (!match) return null;
  const start = Number(match[1]);
  if (!Number.isInteger(start) || start < 0 || start >= fileSize) return null;

  let end: number;
  if (match[2] === "") {
    end = Math.min(start + CHUNK_SIZE - 1, fileSize - 1);
  } else {
    end = Number(match[2]);
    if (!Number.isInteger(end) || end < start) return null;
    // Cap range size — client asked for 500MB in one request? No.
    end = Math.min(end, start + MAX_RANGE_SIZE - 1, fileSize - 1);
  }
  return { start, end };
}

function statAsync(path: string): Promise<{ size: number } | null> {
  return new Promise((resolvePromise) => {
    stat(path, (err, stats) => {
      if (err || !stats.isFile()) resolvePromise(null);
      else resolvePromise({ size: stats.size });
    });
  });
}

// --- Shared Auth (used by GET + HEAD) ---

async function authorize(
  request: Request,
  token: string
): Promise<
  | { ok: true; licenseId: string; assetId: string; filePath: string }
  | { ok: false; response: NextResponse }
> {
  if (!token || !UUID_RE.test(token)) {
    return { ok: false, response: jsonError("Invalid token.", 403) };
  }

  const ip = getClientIp(request);
  const deviceHash = getDeviceHash(request, ip);

  const license = await prisma.license.findUnique({
    where: { accessToken: token },
    select: {
      id: true,
      isRevoked: true,
      status: true,
      expiresAt: true,
      asset: {
        select: { id: true, status: true, storageUrl: true },
      },
    },
  });

  if (!license || license.isRevoked || license.status === "REVOKED") {
    return {
      ok: false,
      response: jsonError("Invalid or revoked token.", 403),
    };
  }
  if (license.expiresAt && license.expiresAt < new Date()) {
    return { ok: false, response: jsonError("Link expired.", 403) };
  }
  if (
    license.asset.status !== "READY" &&
    license.asset.status !== "PROCESSING"
  ) {
    return { ok: false, response: jsonError("Video not available.", 403) };
  }

  // Device must be registered via /api/watch/[token] — stops direct stream sharing
  const session = await prisma.sessionLog.findFirst({
    where: { licenseId: license.id, deviceHash },
    select: { id: true },
  });
  if (!session) {
    return {
      ok: false,
      response: jsonError(
        "Device not registered. Open the watch link first.",
        403
      ),
    };
  }

  const filePath = resolveUploadPath(license.asset.storageUrl);
  if (!filePath) {
    console.error("[stream] Blocked unsafe storageUrl:", {
      assetId: license.asset.id,
      storageUrlPrefix: license.asset.storageUrl.slice(0, 30),
    });
    return { ok: false, response: jsonError("Invalid storage path.", 500) };
  }

  // Touch session — forensic lastActive, fire-and-forget
  prisma.sessionLog
    .update({
      where: { id: session.id },
      data: { lastActive: new Date() },
    })
    .catch((e) => console.error("[stream] Session touch failed:", e));

  return {
    ok: true,
    licenseId: license.id,
    assetId: license.asset.id,
    filePath,
  };
}

// --- HEAD: Player probes file size before streaming ---

export async function HEAD(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token")?.trim() ?? "";
  const auth = await authorize(request, token);
  if (!auth.ok) return auth.response;

  const fileStat = await statAsync(auth.filePath);
  if (!fileStat) return jsonError("Video file not found.", 404);

  const headers = secureHeaders();
  headers.set("Content-Length", String(fileStat.size));
  return new Response(null, { status: 200, headers });
}

// --- GET: Stream ---

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token")?.trim() ?? "";
  const auth = await authorize(request, token);
  if (!auth.ok) return auth.response;

  const fileStat = await statAsync(auth.filePath);
  if (!fileStat) return jsonError("Video file not found.", 404);

  const fileSize = fileStat.size;
  const range = request.headers.get("range");
  const headers = secureHeaders();

  // No Range — return first 1MB chunk (player will request Range after)
  // Never send full file — prevents 5GB RAM spike on first load
  const parsed = range ? parseRange(range, fileSize) : null;

  if (range && !parsed) {
    headers.set("Content-Range", `bytes */${fileSize}`);
    return new Response(null, { status: 416, headers });
  }

  const start = parsed?.start ?? 0;
  const end = parsed?.end ?? Math.min(CHUNK_SIZE - 1, fileSize - 1);
  const contentLength = end - start + 1;

  // Node ReadStream — only this chunk is in memory
  const nodeStream = createReadStream(auth.filePath, { start, end });
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;

  if (parsed) {
    headers.set("Content-Range", `bytes ${start}-${end}/${fileSize}`);
    headers.set("Content-Length", String(contentLength));
    return new Response(webStream, { status: 206, headers });
  }

  headers.set("Content-Length", String(contentLength));
  headers.set("Content-Range", `bytes ${start}-${end}/${fileSize}`);
  return new Response(webStream, { status: 206, headers });
}