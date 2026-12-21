import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Please sign in to update your profile." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const clean = (value: unknown, max: number) =>
      typeof value === "string" ? value.trim().slice(0, max) : undefined;

    const name = clean(body.name, 100);
    const bio = clean(body.bio, 1000);
    const bankName = clean(body.bankName, 100);
    const accountName = clean(body.accountName, 150);
    const accountNumber =
      typeof body.accountNumber === "string"
        ? body.accountNumber.replace(/\D/g, "").slice(0, 20)
        : undefined;

    if (name !== undefined && name.length < 2) {
      return NextResponse.json({ error: "Please enter a valid name." }, { status: 400 });
    }
    if (accountNumber !== undefined && accountNumber.length > 0 && accountNumber.length < 10) {
      return NextResponse.json({ error: "Please enter a valid bank account number." }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        ...(name !== undefined && { name }),
        ...(bio !== undefined && { bio }),
        ...(bankName !== undefined && { bankName }),
        ...(accountNumber !== undefined && { accountNumber }),
        ...(accountName !== undefined && { accountName }),
      },
      select: { name: true, bio: true, bankName: true, accountName: true },
    });

    return NextResponse.json({
      status: "success",
      message: "Profile updated successfully.",
      user: updatedUser,
    });
  } catch {
    return NextResponse.json({ error: "We could not update your profile. Please try again." }, { status: 500 });
  }
}
