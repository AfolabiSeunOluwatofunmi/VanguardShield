import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken, setAuthCookie } from "@/lib/auth";
export async function POST(req: Request) {
  try {
    const { name, email, password, role } = await req.json();
    if (!name || !email || !password) return NextResponse.json({ error: "Name, email, password required" }, { status: 400 });
    if (password.length < 6) return NextResponse.json({ error: "Password must be at least 6 chars" }, { status: 400 });
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return NextResponse.json({ error: "Email already exists" }, { status: 409 });
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({ data: { name, email: email.toLowerCase(), passwordHash, role: role === "CREATOR" ? "CREATOR" : "BUYER", plan: "FREE" } });
    const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role, plan: user.plan });
    setAuthCookie(token);
    return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, plan: user.plan } });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Signup failed" }, { status: 500 }); }
}