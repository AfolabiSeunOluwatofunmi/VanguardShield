import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DUMMY_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

function attemptKey(email: string, ip: string): string {
  return crypto.createHash("sha256").update(`${email}|${ip}`).digest("hex");
}

function lockSeconds(failedCount: number): number {
  if (failedCount >= 10) return 24 * 60 * 60;
  if (failedCount === 9) return 6 * 60 * 60;
  if (failedCount === 8) return 2 * 60 * 60;
  if (failedCount === 7) return 30 * 60;
  if (failedCount === 6) return 5 * 60;
  if (failedCount === 5) return 30;
  if (failedCount === 4) return 5;
  return 0;
}

function waitMessage(seconds: number): string {
  if (seconds >= 24 * 60 * 60) {
    return "Too many unsuccessful sign-in attempts. For your security, please try again tomorrow or reset your password.";
  }
  if (seconds >= 3600) {
    const hours = Math.ceil(seconds / 3600);
    return `Too many unsuccessful sign-in attempts. Please wait ${hours} hour${hours === 1 ? "" : "s"} before trying again, or reset your password.`;
  }
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60);
    return `Too many unsuccessful sign-in attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} before trying again.`;
  }
  return `Too many unsuccessful sign-in attempts. Please wait ${seconds} seconds before trying again.`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const keyHash = attemptKey(email, getClientIp(request));
    const now = new Date();
    const existingAttempt = await prisma.loginAttempt.findUnique({
      where: { keyHash },
    });

    if (existingAttempt?.lockedUntil && existingAttempt.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil(
        (existingAttempt.lockedUntil.getTime() - now.getTime()) / 1000
      );
      return NextResponse.json(
        { error: waitMessage(retryAfterSeconds), retryAfterSeconds },
        { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    const passwordMatches = await bcrypt.compare(
      password,
      user?.passwordHash || DUMMY_HASH
    );

    if (!user || !passwordMatches || user.isActive === false) {
      const lastFailedAt = existingAttempt?.lastFailedAt
        ? new Date(existingAttempt.lastFailedAt).getTime()
        : 0;
      const withinWindow = Date.now() - lastFailedAt < 24 * 60 * 60 * 1000;
      const failedCount = withinWindow ? Number(existingAttempt?.failedCount || 0) + 1 : 1;
      const seconds = lockSeconds(failedCount);
      const lockedUntil = seconds > 0 ? new Date(Date.now() + seconds * 1000) : null;

      await prisma.loginAttempt.upsert({
        where: { keyHash },
        create: { keyHash, failedCount, lockedUntil, lastFailedAt: now },
        update: { failedCount, lockedUntil, lastFailedAt: now },
      });

      if (seconds > 0) {
        return NextResponse.json(
          { error: waitMessage(seconds), retryAfterSeconds: seconds },
          { status: 429, headers: { "Retry-After": String(seconds) } }
        );
      }

      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await prisma.loginAttempt.deleteMany({ where: { keyHash } });

    const token = signToken(user.id, user.email, user.plan);
    const response = NextResponse.json({
      ok: true,
      status: "success",
      message: "Signed in successfully.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        isVerified: user.isVerified ?? false,
      },
    });

    response.cookies.set("token", token, {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch (error: any) {
    console.error("[LOGIN ERROR]", error?.message);
    return NextResponse.json(
      { error: "We could not sign you in. Please try again." },
      { status: 500 }
    );
  }
}
