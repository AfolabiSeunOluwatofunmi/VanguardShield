import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPlan } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/products - Marketplace list - MUST NEVER 500
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const category = url.searchParams.get("category") || "";
    const search = url.searchParams.get("search") || url.searchParams.get("q") || "";
    const sort = url.searchParams.get("sort") || "newest";
    const status = url.searchParams.get("status") || "PUBLISHED";

    const where: any = {};
    if (status !== "ALL") where.status = status;
    if (category && category !== "All" && category !== "ALL") where.category = category;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { category: { contains: search } },
      ];
    }

    let orderBy: any = { createdAt: "desc" };
    if (sort === "price-low") orderBy = { priceNGN: "asc" };
    if (sort === "price-high") orderBy = { priceNGN: "desc" };
    if (sort === "best-selling") orderBy = { salesCount: "desc" };
    if (sort === "rating") orderBy = { avgRating: "desc" };

    const products = await prisma.product.findMany({
      where,
      orderBy,
      take: 100,
      include: {
        creator: { select: { id: true, name: true, email: true, plan: true, isVerified: true, avatarUrl: true } },
      },
    });

    return NextResponse.json({ ok: true, products, count: products.length });
  } catch (e: any) {
    console.log("[PRODUCTS GET ERROR]", e?.message);
    // Never 500 to frontend - return empty list + error so Marketplace still loads
    return NextResponse.json({ ok: false, products: [], count: 0, error: e?.message || "Failed to load products" }, { status: 200 });
  }
}

// POST /api/products - Create product - Only PRO / PREMIUM + Verified
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login first to upload." }, { status: 401 });

    const plan = getPlan(user.plan || "FREE");
    if (!plan.canList) {
      return NextResponse.json({ error: "FREE plan cannot list. Upgrade to Pro (50GB) or Premium (1TB) to sell." }, { status: 403 });
    }
    if (!user.isVerified) {
      return NextResponse.json({ error: "Verify your email first. Go to Dashboard > Verify Now." }, { status: 403 });
    }

    const body = await req.json();
    const title = (body.title || "").trim();
    const description = (body.description || "").trim();
    const category = body.category || "Video Course";
    const priceNGN = Number(body.priceNGN || 0);
    const thumbnailUrl = body.thumbnailUrl || null;
    const fileUrl = body.fileUrl || null;

    if (!title || !description) return NextResponse.json({ error: "Title and description are required." }, { status: 400 });
    if (!priceNGN || priceNGN < 100) return NextResponse.json({ error: "Price must be at least NGN 100." }, { status: 400 });

    // Check product limit
    const existingCount = await prisma.product.count({ where: { creatorId: user.id } });
    if (existingCount >= plan.maxProducts) {
      return NextResponse.json({ error: `You have reached your ${plan.name} limit of ${plan.maxProducts} products.` }, { status: 403 });
    }

    const product = await prisma.product.create({
      data: {
        creatorId: user.id,
        title,
        description,
        category,
        priceNGN,
        thumbnailUrl,
        fileUrl,
        fileType: body.fileType || "VIDEO",
        status: body.status || "DRAFT",
      },
    });

    return NextResponse.json({ ok: true, product, message: "Product created. Publish it to show in Marketplace." });
  } catch (e: any) {
    console.log("[PRODUCTS POST ERROR]", e?.message);
    return NextResponse.json({ error: e?.message || "Failed to create product" }, { status: 500 });
  }
}
