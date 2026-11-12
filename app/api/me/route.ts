import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return NextResponse.json({ user: null, cartCount: 0 });
  const cartCount = await prisma.cartItem.count({ where: { userId: user.id } });
  return NextResponse.json({ user, cartCount });
}