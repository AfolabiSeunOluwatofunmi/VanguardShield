import { jsonSafe } from "@/lib/serialize";
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, plan: user.plan, role: user.role, isVerified: user.isVerified } });
}

