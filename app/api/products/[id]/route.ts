import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { jsonSafe } from "@/lib/serialize";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: { creator: { select: { id: true, name: true, email: true, plan: true, isVerified: true, avatarUrl: true } }, reviews: { include: { user: { select: { name: true, avatarUrl: true } } }, take: 10 } },
    });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    return NextResponse.json(jsonSafe({ ok: true, product }));
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed" }, { status: 500 });
  }
}
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login first" }, { status: 401 });
    const existing = await prisma.product.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    if (existing.creatorId !== user.id && user.role !== "ADMIN") return NextResponse.json({ error: "You can only edit your own product" }, { status: 403 });
    const body = await req.json();
    const data: any = {};
    if (body.title) data.title = body.title;
    if (body.description) data.description = body.description;
    if (body.category) data.category = body.category;
    if (body.priceNGN !== undefined) data.priceNGN = Number(body.priceNGN);
    if (body.thumbnailUrl !== undefined) data.thumbnailUrl = body.thumbnailUrl;
    if (body.fileUrl !== undefined) data.fileUrl = body.fileUrl;
    if (body.status) data.status = body.status;
    const product = await prisma.product.update({ where: { id: params.id }, data });
    return NextResponse.json(jsonSafe({ ok: true, product }));
  } catch (e: any) { return NextResponse.json({ error: e?.message }, { status: 500 }); }
}