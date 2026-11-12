import { NextResponse } from "next/server";
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ============================================================
// POST /api/auth/register — VanguardShield Creator Signup
// Matches login exactly: bcryptjs, { creatorId, email }, 8h
// Plan: FREE by default — 5GB total, 1GB per file, 2 devices
// Security: bcrypt 10, email normalized, P2002 race handled,
// generic errors, never returns passwordHash or apiKey.
// ESLint clean: zero `any` — strict TypeScript.
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

type TokenPayload = { creatorId: string; email: string };

type RegisterBody = {
  name?: unknown;
  email?: unknown;
  password?: unknown;
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isPrismaUniqueError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function POST(request: Request) {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    console.error("[register] JWT_SECRET missing in .env");
    return NextResponse.json(
      { status: "error", error: "Server misconfigured." },
      { status: 500 }
    );
  }

  try {
    const rawBody: unknown = await request.json().catch(() => null);
    const body: RegisterBody =
      typeof rawBody === "object" && rawBody !== null
        ? (rawBody as RegisterBody)
        : {};

    const name = asString(body.name).trim().replace(/\s+/g, " ");
    const email = asString(body.email).trim().toLowerCase();
    const password = asString(body.password);

    // --- Validation ---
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

    // --- Duplicate check (fast path) ---
    const existing = await prisma.creator.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          status: "error",
          error: "An account with this email already exists. Please login.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // --- Create (race-safe: P2002 handled below) ---
    let creator;
    try {
      creator = await prisma.creator.create({
        data: {
          name,
          email,
          passwordHash,
          plan: "FREE",
          storageUsed: BigInt(0),
          isActive: true,
          isVerified: false,
        },
        select: {
          id: true,
          name: true,
          email: true,
          plan: true,
          isVerified: true,
        },
      });
    } catch (error: unknown) {
      if (isPrismaUniqueError(error)) {
        return NextResponse.json(
          {
            status: "error",
            error: "An account with this email already exists. Please login.",
          },
          { status: 409 }
        );
      }
      throw error;
    }

    // --- Token — identical shape to login ---
    const payload: TokenPayload = {
      creatorId: creator.id,
      email: creator.email,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });

    return NextResponse.json(
      {
        status: "success",
        token,
        creator: {
          id: creator.id,
          name: creator.name,
          email: creator.email,
          plan: creator.plan,
          isVerified: creator.isVerified,
        },
        message: "Account created. Welcome to VanguardShield.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[register] Failed:", error);
    return NextResponse.json(
      { status: "error", error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}