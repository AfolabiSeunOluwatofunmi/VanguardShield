import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { getPlan } from "@/lib/plans";

// ============================================================
// GET /api/videos — List Creator's Vault
// Schema CONFIRMED: Creator(name, plan, storageUsed, isActive, isVerified)
// Asset(description, status, durationSec, fileSizeBytes, priceNGN,
//       isForSale, isWatermarked, maxDevices, licenses[])
// SECURITY: NEVER return storageUrl / thumbnailUrl raw path.
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

type JwtPayload = { creatorId: string };

export async function GET(request: Request) {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    console.error("[videos] JWT_SECRET is not set");
    return NextResponse.json({ status: "error", error: "Server misconfigured." }, { status: 500 });
  }
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ status: "error", error: "Unauthorized." }, { status: 401 });
  }
  try {
    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(authHeader.split(" ")[1], JWT_SECRET) as JwtPayload;
    } catch {
      return NextResponse.json({ status: "error", error: "Invalid or expired token." }, { status: 401 });
    }
    if (!decoded.creatorId) {
      return NextResponse.json({ status: "error", error: "Invalid token payload." }, { status: 401 });
    }

    const creator = await prisma.creator.findUnique({
      where: { id: decoded.creatorId },
      select: { id: true, email: true, name: true, plan: true, storageUsed: true, isActive: true, isVerified: true, planExpiresAt: true },
    });
    if (!creator) return NextResponse.json({ status: "error", error: "Creator not found." }, { status: 404 });
    if (!creator.isActive) return NextResponse.json({ status: "error", error: "Account is deactivated. Contact support." }, { status: 403 });

    const plan = getPlan(creator.plan);
    const storageUsed = Number(creator.storageUsed);
    const storageTotal = plan.totalStorageBytes;
    const storageRemaining = Math.max(0, storageTotal - storageUsed);
    const storagePercent = Math.min(100, Math.round((storageUsed / storageTotal) * 100));

    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10) || 20));
    const skip = (page - 1) * limit;

    const [assets, totalCount] = await Promise.all([
      prisma.asset.findMany({
        where: { creatorId: decoded.creatorId },
        orderBy: { createdAt: "desc" },
        skip, take: limit,
        select: {
          id: true, title: true, description: true, fileType: true, status: true,
          isWatermarked: true, isForSale: true, priceNGN: true, maxDevices: true,
          durationSec: true, fileSizeBytes: true, createdAt: true, updatedAt: true,
          _count: { select: { licenses: true } },
        },
      }),
      prisma.asset.count({ where: { creatorId: decoded.creatorId } }),
    ]);

    const safeAssets = assets.map((a) => ({
      ...a,
      fileSizeBytes: Number(a.fileSizeBytes),
      licensesCount: a._count.licenses,
      _count: undefined,
    }));

    return NextResponse.json({
      status: "success",
      assets: safeAssets,
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit), hasNext: skip + assets.length < totalCount },
      plan: creator.plan, planLabel: plan.label, planExpiresAt: creator.planExpiresAt,
      maxFileBytes: plan.maxFileBytes, maxDevices: plan.maxDevices,
      storageUsed, storageTotal, storageRemaining, storagePercent,
      creator: { name: creator.name, email: creator.email, isVerified: creator.isVerified },
    });
  } catch (error) {
    console.error("[videos] Failed to list assets:", error);
    return NextResponse.json({ status: "error", error: "Failed to load videos." }, { status: 500 });
  }
}