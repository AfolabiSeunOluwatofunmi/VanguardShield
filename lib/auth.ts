import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim() || "";
  if (secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

export interface AuthenticatedUser {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  plan: "FREE" | "PRO" | "PREMIUM";
  isVerified: boolean;
  emailVerified: Date | null;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const token = cookies().get("token")?.value;
    if (!token) return null;

    const decoded: any = jwt.verify(token, getJwtSecret());
    const userId = decoded.userId || decoded.id;
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        plan: true,
        planExpiresAt: true,
        isVerified: true,
        emailVerified: true,
        isActive: true,
      },
    });

    if (!user || (user as any).isActive === false) return null;

    const storedPlan = ((user.plan as any) || "FREE") as AuthenticatedUser["plan"];
    const planExpired =
      storedPlan !== "FREE" &&
      user.planExpiresAt &&
      new Date(user.planExpiresAt).getTime() <= Date.now();

    return {
      id: user.id,
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      plan: planExpired ? "FREE" : storedPlan,
      isVerified: (user as any).isVerified ?? false,
      emailVerified: (user as any).emailVerified ?? null,
    };
  } catch {
    return null;
  }
}

export const getSessionUser = getCurrentUser;

export async function requireProCreator() {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized. Please sign in.", status: 401 };
  if (!user.isVerified) return { error: "You must verify your email before publishing.", status: 403 };
  if (user.plan === "FREE") return { error: "Free plan cannot list. Upgrade to Pro or Premium.", status: 403 };
  return { user, error: null };
}

export async function requireAdPublisher() {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized. Please sign in.", status: 401 };
  if (!user.isVerified) return { error: "Email verification required to run ads.", status: 403 };
  if (user.plan === "FREE") return { error: "Free plan cannot run ads. Upgrade to Pro.", status: 403 };
  return { user, error: null };
}

export function signToken(userId: string, email: string, plan: string) {
  return jwt.sign(
    { userId, email, plan, role: plan },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}
