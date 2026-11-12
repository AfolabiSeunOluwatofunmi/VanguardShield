import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signToken, setAuthCookie } from "@/lib/auth";
export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role, plan: user.plan });
    setAuthCookie(token);
    return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, plan: user.plan } });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Login failed" }, { status: 500 }); }
}