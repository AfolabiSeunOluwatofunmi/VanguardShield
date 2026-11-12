import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken, setAuthCookie } from "@/lib/auth";

// ============================================================
// POST /api/auth/register — VanguardShield Signup
// Single auth system: User model + lib/auth.ts, same as login.
// - No role input: everyone starts as BUYER, role never user-controlled
// - Plan FREE by default, email normalized, P2002 race-safe
// - Never returns passwordHash
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(request: Request) {
  try {
    const raw: unknown = await request.json().catch(() => null);
    const body =
      typeof raw === "object" && raw !== null
        ? (raw as Record<string, unknown>)
        : {};

    const name =
      typeof body.name === "string"
        ? body.name.trim().replace(/\s+/g, " ")
        : "";
    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";
    const password =
      typeof body.password === "string" ? body.password : "";

    if (!name || name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { status: "error", error: "Name must be 2-80 characters." },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { status: "error", error: "Valid email is required." },
        { status: 400 }
      );
    }
    if (password.length < 6 || password.length > 100) {
      return NextResponse.json(
        { status: "error", error: "Password must be 6-100 characters." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { status: "error", error: "An account with this email already exists. Please login." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    let user;
    try {
      user = await prisma.user.create({
        data: { name, email, passwordHash, role: "BUYER", plan: "FREE" },
        select: { id: true, name: true, email: true, role: true, plan: true },
      });
    } catch (e: unknown) {
      // Race: two requests at same time — treat as duplicate
      if (
        typeof e === "object" &&
        e !== null &&
        "code" in e &&
        (e as { code: string }).code === "P2002"
      ) {
        return NextResponse.json(
          { status: "error", error: "An account with this email already exists. Please login." },
          { status: 409 }
        );
      }
      throw e;
    }

    // Same token shape as login — getCurrentUser() will work
    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      plan: user.plan,
    });
    setAuthCookie(token);

    return NextResponse.json(
      {
        status: "success",
        ok: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          plan: user.plan,
        },
        message: "Account created. Welcome to VanguardShield.",
      },
      { status: 201 }
    );
  } catch (e) {
    console.error("[register] Failed:", e);
    return NextResponse.json(
      { status: "error", error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}