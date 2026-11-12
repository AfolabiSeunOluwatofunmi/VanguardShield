import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const sort = searchParams.get("sort") || "newest";
  const where: any = { status: "PUBLISHED" };
  if (category && category !== "ALL") where.category = category;
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }];
  const orderBy: any = sort === "price-low" ? { priceNGN: "asc" } : sort === "price-high" ? { priceNGN: "desc" } : sort === "popular" ? { salesCount: "desc" } : { createdAt: "desc" };
  const products = await prisma.product.findMany({ where, orderBy, take: 50, include: { creator: { select: { name: true, avatarUrl: true } } } });
  return NextResponse.json({ products });
}