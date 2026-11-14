import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, category: true, status: true, creatorId: true, priceNGN: true },
  });
  return NextResponse.json({ count: products.length, products }, { headers: { "Cache-Control": "no-store" } });
}