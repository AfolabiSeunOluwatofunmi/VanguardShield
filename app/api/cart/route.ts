import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const items = await prisma.cartItem.findMany({ where: { userId: user.id }, include: { product: { include: { creator: { select: { name: true } } } } }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ items });
}
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { productId } = await req.json();
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status !== "PUBLISHED") return NextResponse.json({ error: "Product not found" }, { status: 404 });
  if (product.creatorId === user.id) return NextResponse.json({ error: "Cannot buy your own product" }, { status: 400 });
  const existing = await prisma.cartItem.findFirst({ where: { userId: user.id, productId } });
  if (existing) return NextResponse.json({ ok: true, already: true });
  const item = await prisma.cartItem.create({ data: { userId: user.id, productId } });
  return NextResponse.json({ ok: true, item });
}
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { productId } = await req.json();
  await prisma.cartItem.deleteMany({ where: { userId: user.id, productId } });
  return NextResponse.json({ ok: true });
}