import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Please sign in to request a payout." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id },
      select: { bankName: true, accountNumber: true, accountName: true },
    });

    if (!user?.bankName || !user.accountNumber || !user.accountName) {
      return NextResponse.json(
        { error: "Please add your bank account details in your profile before requesting a payout." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const requestedAmount = Number(body.amount);
    if (!Number.isFinite(requestedAmount) || requestedAmount < 10000) {
      return NextResponse.json({ error: "The minimum payout amount is NGN 10,000." }, { status: 400 });
    }

    return NextResponse.json({
      status: "success",
      message: "Payout request submitted successfully. Processing takes 2-5 business days.",
      requestedAmount,
      bank: {
        bankName: user.bankName,
        accountNumber: `******${user.accountNumber.slice(-4)}`,
        accountName: user.accountName,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "We could not process your payout request. Please try again." },
      { status: 500 }
    );
  }
}
