import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

// ============================================================
// VanguardShield — Authentication
// SECURITY: Fail closed. No fallback secret.
// If JWT_SECRET is missing, server MUST NOT start.
// - Token: 7d, httpOnly cookie vs_token
// - getCurrentUser(): never returns BigInt, never returns passwordHash
// - All DB reads use explicit select — no accidental leaks
// ============================================================

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error(
    "FATAL: JWT_SECRET is not set in .env. Server will not start without it."
  );
}

if (JWT_SECRET.length < 32) {
  throw new Error(
    'FATAL: JWT_SECRET must be at least 32 characters. Generate with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"'
  );
}

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  plan: string;
  storageUsed: number;
};

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(user: Omit<AuthUser, "storageUsed"> | AuthUser) {
  // Token payload is intentionally small — no storageUsed, no secrets
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    plan: user.plan,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string;
      email: string;
      name: string;
      role: string;
      plan: string;
    };
    if (!decoded?.id || !decoded?.email) return null;
    return { ...decoded, storageUsed: 0 };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = cookies().get("vs_token")?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      plan: true,
      storageUsed: true,
    },
  });
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    plan: user.plan,
    // FIX: Prisma BigInt cannot be JSON-serialized.
    // Convert to Number here — this was crashing /api/me with 500.
    storageUsed: Number(user.storageUsed),
  };
}

export function setAuthCookie(token: string) {
  cookies().set("vs_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie() {
  cookies().set("vs_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}