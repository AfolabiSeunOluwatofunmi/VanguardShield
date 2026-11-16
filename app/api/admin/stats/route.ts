import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Login first" }, { status: 401 });
    if (user.role !== "ADMIN" && user.email !== "timmygilded222@gmail.com") {
      return NextResponse.json({ error: "Admin only" }, { status: 403 });
    }
    const [totalUsers, totalProducts, totalOrders, pendingPayouts] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.payoutRequest.count({ where: { status: "PENDING" } }),
    ]);
    const orders = await prisma.order.findMany({ where: { status: "SUCCESS" }, select: { totalNGN: true } });
    const totalRevenue = orders.reduce((sum, o) => sum + Math.floor(o.totalNGN * 0.1), 0);
    const totalSales = orders.length;
    return NextResponse.json({ totalUsers, totalProducts, totalOrders, totalSales, revenue: totalRevenue, totalRevenue, pendingPayouts });
  } catch (e: any) {
    return NextResponse.json({ totalUsers: 0, totalProducts: 0, totalOrders: 0, totalSales: 0, revenue: 0, totalRevenue: 0, pendingPayouts: 0, error: e?.message }, { status: 200 });
  }
}

