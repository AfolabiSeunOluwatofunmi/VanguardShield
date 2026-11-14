import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
const JWT_SECRET = process.env.JWT_SECRET || 'vanguard_super_secure_enterprise_jwt_secret_2026_key!';
export interface AuthenticatedUser { id: string; userId: string; name: string; email: string; role: string; plan: 'FREE' | 'PRO' | 'PREMIUM'; isVerified: boolean; emailVerified: Date | null; }
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const token = cookies().get('token')?.value;
    if (!token) return null;
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId || decoded.id }, select: { id: true, name: true, email: true, role: true, plan: true, planExpiresAt: true, isVerified: true, emailVerified: true, isActive: true, avatarUrl: true, bio: true, bankName: true, accountNumber: true, accountName: true, createdAt: true, updatedAt: true } });
    if (!user) return null;
    return { id: user.id, userId: user.id, name: user.name, email: user.email, role: user.role, plan: (user.plan as any) || 'FREE', isVerified: (user as any).isVerified ?? false, emailVerified: (user as any).emailVerified ?? null };
  } catch { return null; }
}
export const getSessionUser = getCurrentUser;
export async function requireProCreator() {
  const user = await getCurrentUser();
  if (!user) return { error: 'Unauthorized. Please sign in.', status: 401 };
  if (!user.isVerified) return { error: 'You must verify your email before publishing.', status: 403 };
  if (user.plan === 'FREE') return { error: 'Free plan cannot list. Upgrade to Pro or Premium.', status: 403 };
  return { user, error: null };
}
export async function requireAdPublisher() {
  const user = await getCurrentUser();
  if (!user) return { error: 'Unauthorized. Please sign in.', status: 401 };
  if (!user.isVerified) return { error: 'Email verification required to run ads.', status: 403 };
  if (user.plan === 'FREE') return { error: 'Free plan cannot run ads. Upgrade to Pro.', status: 403 };
  return { user, error: null };
}
export function signToken(userId: string, email: string, plan: string) {
  return jwt.sign({ userId, email, role: plan }, JWT_SECRET, { expiresIn: '7d' });
}

