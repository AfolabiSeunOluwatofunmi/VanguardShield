import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ items: [] });
    const items = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { product: { include: { creator: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ items: [], error: e?.message || "Cart load failed" });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login required — please login first" }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const productId = body.productId || body.product_id || body.id;
    if (!productId) return NextResponse.json({ error: "Missing productId" }, { status: 400 });

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    // If you are the creator, you cannot buy your own product — this is the 400 you keep seeing
    if (product.creatorId === user.id) {
      return NextResponse.json({ error: "You cannot buy your own product. Login as a different buyer account to test purchase." }, { status: 400 });
    }

    const existing = await prisma.cartItem.findFirst({ where: { userId: user.id, productId } });
    if (existing) return NextResponse.json({ ok: true, already: true, message: "Already in cart" });

    const item = await prisma.cartItem.create({ data: { userId: user.id, productId } });
    return NextResponse.json({ ok: true, item });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Add to cart failed" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
    const { productId } = await req.json();
    await prisma.cartItem.deleteMany({ where: { userId: user.id, productId } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: "Remove failed" }, { status: 500 });
  }
}
