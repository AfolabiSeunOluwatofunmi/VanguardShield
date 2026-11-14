import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

    const products = await prisma.product.findMany({
      where: { creatorId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, category: true, priceNGN: true, status: true, salesCount: true, createdAt: true },
    });

    const published = products.filter((p) => p.status === "PUBLISHED").length;
    const totalSales = products.reduce((s, p) => s + (p.salesCount || 0), 0);
    const gross = products.reduce((s, p) => s + (p.salesCount || 0) * p.priceNGN, 0);

    return NextResponse.json({
      user: { name: user.name, email: user.email },
      products,
      stats: { total: products.length, published, totalSales, gross, earnings: Math.round(gross * 0.9) },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[GET /api/dashboard]", e);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}
