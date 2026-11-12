import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const product = await prisma.product.findUnique({ where: { id: params.id }, include: { creator: { select: { id: true, name: true, avatarUrl: true, plan: true } }, reviews: { include: { user: { select: { name: true, avatarUrl: true } } }, take: 10, orderBy: { createdAt: "desc" } } } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const existing = await prisma.product.findUnique({ where: { id: params.id } });
  if (!existing || existing.creatorId !== user.id) return NextResponse.json({ error: "Not your product" }, { status: 403 });
  const { status } = await req.json();
  if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  const updated = await prisma.product.update({ where: { id: params.id }, data: { status } });
  return NextResponse.json({ ok: true, product: updated });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const existing = await prisma.product.findUnique({ where: { id: params.id } });
  if (!existing || existing.creatorId !== user.id) return NextResponse.json({ error: "Not your product" }, { status: 403 });
  await prisma.product.delete({ where: { id: params.id } });
  await prisma.user.update({ where: { id: user.id }, data: { storageUsed: { decrement: existing.fileSizeBytes } } });
  return NextResponse.json({ ok: true });
}