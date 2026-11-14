import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  // Test 1: exactly like /api/debug — should work
  try {
    const all = await prisma.product.findMany({ take: 5 });
    // Test 2: with status filter — this is what /api/products does
    const published = await prisma.product.findMany({
      where: { status: "PUBLISHED" as any },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    // Test 3: with category filter
    const ebook = await prisma.product.findMany({
      where: { status: "PUBLISHED" as any, category: "EBOOK" as any },
      take: 5,
    });
    return NextResponse.json({
      test1_all_count: all.length,
      test2_published_count: published.length,
      test2_titles: published.map((p: any) => p.title),
      test3_ebook_count: ebook.length,
      ok: true,
    });
  } catch (e: any) {
    // SHOW the real error in browser, don't hide it
    return NextResponse.json({
      ok: false,
      message: String(e?.message || e),
      code: e?.code || null,
      meta: e?.meta || null,
    });
  }
}