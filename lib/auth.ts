import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
const JWT_SECRET = process.env.JWT_SECRET || "vanguardshield-dev-secret";
export type AuthUser = { id: string; email: string; name: string; role: string; plan: string };
export async function hashPassword(password: string) { return bcrypt.hash(password, 10); }
export async function verifyPassword(password: string, hash: string) { return bcrypt.compare(password, hash); }
export function signToken(user: AuthUser) { return jwt.sign(user, JWT_SECRET, { expiresIn: "7d" }); }
export function verifyToken(token: string): AuthUser | null {
  try { return jwt.verify(token, JWT_SECRET) as AuthUser; } catch { return null; }
}
export async function getCurrentUser() {
  const token = cookies().get("vs_token")?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  const user = await prisma.user.findUnique({ where: { id: payload.id } });
  if (!user) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role, plan: user.plan, storageUsed: user.storageUsed };
}
export function setAuthCookie(token: string) {
  cookies().set("vs_token", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export function clearAuthCookie() {
  cookies().set("vs_token", "", { httpOnly: true, path: "/", maxAge: 0 });
}