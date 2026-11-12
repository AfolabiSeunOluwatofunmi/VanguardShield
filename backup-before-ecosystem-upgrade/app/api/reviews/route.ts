import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { productId, rating, comment } = await req.json();
  if (!rating || rating < 1 || rating > 5) return NextResponse.json({ error: "Rating 1-5 required" }, { status: 400 });
  const purchased = await prisma.orderItem.findFirst({ where: { productId, order: { buyerId: user.id, status: "PAID" } } });
  if (!purchased) return NextResponse.json({ error: "Buy this product to review it" }, { status: 403 });
  const review = await prisma.review.upsert({ where: { productId_userId: { productId, userId: user.id } }, create: { productId, userId: user.id, rating, comment: comment || null }, update: { rating, comment: comment || null } });
  const agg = await prisma.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: { rating: true } });
  await prisma.product.update({ where: { id: productId }, data: { avgRating: agg._avg.rating || 0, reviewCount: agg._count.rating } });
  return NextResponse.json({ ok: true, review });
}