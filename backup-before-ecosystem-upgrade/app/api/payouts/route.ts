import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
async function getBalance(creatorId: string) {
  const earned = await prisma.orderItem.aggregate({ where: { creatorId, order: { status: "PAID" } }, _sum: { creatorEarnsNGN: true } });
  const requested = await prisma.payoutRequest.aggregate({ where: { creatorId, status: { in: ["PENDING", "APPROVED"] } }, _sum: { amountNGN: true } });
  return (earned._sum.creatorEarnsNGN || 0) - (requested._sum.amountNGN || 0);
}
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const payouts = await prisma.payoutRequest.findMany({ where: { creatorId: user.id }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ payouts, balance: await getBalance(user.id) });
}
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { amountNGN, bankName, accountNumber, accountName } = await req.json();
  if (!amountNGN || amountNGN < 10000) return NextResponse.json({ error: "Minimum payout is ₦10,000" }, { status: 400 });
  if (!bankName || !accountNumber || !accountName) return NextResponse.json({ error: "Bank details required" }, { status: 400 });
  const balance = await getBalance(user.id);
  if (balance < amountNGN) return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
  const payout = await prisma.payoutRequest.create({ data: { creatorId: user.id, amountNGN, bankName, accountNumber, accountName, status: "PENDING" } });
  return NextResponse.json({ ok: true, payout });
}