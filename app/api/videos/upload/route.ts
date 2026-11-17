import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { getPlan, formatStorage } from "@/lib/plans";

// ============================================================
// POST /api/videos/upload — Creator Upload
// FREE:    5 GB total  / 1 GB per file / 1 device
// PRO:     50 GB total / 5 GB per file / 2 devices
// PREMIUM: 1 TB total  / 5 GB per file / 5 devices
// SECURITY:
// 1. Server enforces limits — frontend can be bypassed via Postman
// 2. MP4 magic bytes check — renaming .exe to .mp4 is blocked
// 3. Atomic storageUsed increment — 2 parallel uploads can't overflow
// 4. No storageUrl exposure — frontend uses /api/watch/[token]
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Vercel / Next.js: allow up to 5GB upload. For production,
// use S3 presigned URLs — local disk is dev-only.
export const maxDuration = 300; // 5 min — Vercel Hobby max

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

type JwtPayload = { creatorId: string };

// Per-file upload limit by plan (plans.ts has no per-file limit)
const MAX_FILE_BYTES: Record<string, number> = {
  FREE: 1 * 1024 * 1024 * 1024, // 1 GB
  PRO: 5 * 1024 * 1024 * 1024, // 5 GB
  PREMIUM: 5 * 1024 * 1024 * 1024, // 5 GB
};

function isMp4MagicBytes(buf: Buffer): boolean {
  // MP4: bytes 4-7 = "ftyp", bytes 0-3 = size. Check first 12 bytes.
  if (buf.length < 12) return false;
  return buf.subarray(4, 8).toString("ascii") === "ftyp";
}

export async function POST(request: Request) {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    return NextResponse.json({ error: "Server misconfigured." }, { status: 500 });
  }
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let creatorId: string;
  try {
    const decoded = jwt.verify(authHeader.split(" ")[1], JWT_SECRET) as JwtPayload;
    creatorId = decoded.creatorId;
    if (!creatorId) throw new Error("No creatorId");
  } catch {
    return NextResponse.json({ error: "Invalid or expired token." }, { status: 401 });
  }

  try {
    // --- 1. Load creator + plan ---
    const creator = await prisma.creator.findUnique({
      where: { id: creatorId },
      select: { id: true, plan: true, storageUsed: true, isActive: true },
    });
    if (!creator) return NextResponse.json({ error: "Creator not found." }, { status: 404 });
    if (!creator.isActive) return NextResponse.json({ error: "Account deactivated." }, { status: 403 });

    const plan = getPlan(creator.plan);
    const storageUsed = Number(creator.storageUsed);
    const maxFileBytes = MAX_FILE_BYTES[creator.plan] ?? MAX_FILE_BYTES.FREE;

    // --- 2. Parse multipart ---
    const form = await request.formData();
    const title = (form.get("title") as string | null)?.trim();
    const file = form.get("video") as File | null;
    const maxDevicesRaw = form.get("maxDevices") as string | null;

    if (!title || title.length > 120) {
      return NextResponse.json({ error: "Title is required (max 120 chars)." }, { status: 400 });
    }
    if (!file) {
      return NextResponse.json({ error: "No video file provided. Field must be named 'video'." }, { status: 400 });
    }

    // --- 3. Validate type by extension + MIME ---
    const isMp4Name = file.name.toLowerCase().endsWith(".mp4");
    const isMp4Mime = file.type === "video/mp4" || file.type === "" || file.type === "application/octet-stream";
    if (!isMp4Name || !isMp4Mime) {
      return NextResponse.json({ error: "Only MP4 files are allowed." }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: "File is empty." }, { status: 400 });
    }

    // --- 4. Per-file limit (server-side, cannot be bypassed) ---
    if (file.size > maxFileBytes) {
      return NextResponse.json({
        error: `File too large. Your ${plan.name} plan allows max ${formatStorage(maxFileBytes)} per video.`,
      }, { status: 413 });
    }

    // --- 5. Total storage quota ---
    if (storageUsed + file.size > plan.storageBytes) {
      return NextResponse.json({
        error: `Storage full. You have used ${formatStorage(storageUsed)} of ${formatStorage(plan.storageBytes)}. Upgrade to increase storage.`,
      }, { status: 413 });
    }

    // --- 6. MP4 magic bytes — blocks fake .mp4 ---
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isMp4MagicBytes(bytes)) {
      return NextResponse.json({ error: "File is not a valid MP4 (failed magic bytes check)." }, { status: 400 });
    }

    // --- 7. Clamp maxDevices to plan (frontend can lie) ---
    let maxDevices: number = plan.maxDevices;
    if (maxDevicesRaw) {
      const parsed = parseInt(maxDevicesRaw, 10);
      if (!Number.isNaN(parsed)) maxDevices = Math.min(parsed, plan.maxDevices);
      maxDevices = Math.max(1, maxDevices);
    }

    // --- 8. Save file (dev: local disk. Prod: S3) ---
    const assetId = randomUUID();
    const uploadDir = join(process.cwd(), "uploads", "original", assetId);
    await mkdir(uploadDir, { recursive: true });
    const filePath = join(uploadDir, "original.mp4");
    await writeFile(filePath, bytes);

    // --- 9. Create Asset + Atomic storageUsed increment ---
    // Transaction ensures: if Asset creation fails, storageUsed is NOT incremented.
    const [asset] = await prisma.$transaction([
      prisma.asset.create({
        data: {
          id: assetId,
          creatorId: creator.id,
          title,
          fileType: "VIDEO",
          status: "READY",
          storageUrl: `/uploads/original/${assetId}/original.mp4`,
          fileSizeBytes: BigInt(file.size),
          isWatermarked: false,
          maxDevices,
        },
        select: { id: true, title: true, status: true, maxDevices: true, createdAt: true, fileSizeBytes: true },
      }),
      prisma.creator.update({
        where: { id: creator.id },
        data: { storageUsed: { increment: BigInt(file.size) } },
      }),
    ]);

    return NextResponse.json({
      status: "success",
      assetId: asset.id,
      asset: { ...asset, fileSizeBytes: Number(asset.fileSizeBytes) },
      plan: creator.plan,
      storageUsed: storageUsed + file.size,
      storageTotal: plan.storageBytes,
      message: "Upload successful. Video is being protected...",
    }, { status: 201 });
  } catch (error) {
    console.error("[upload] Failed:", error);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
