import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const orders = await prisma.order.findMany({ where: { buyerId: user.id }, include: { items: { include: { product: true } } }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ orders });
}
