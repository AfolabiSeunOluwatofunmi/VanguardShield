import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  clearAuthCookie();
  return NextResponse.json({ ok: true });
}

// Accept GET too — header may call logout via link/navigation
export async function GET() {
  clearAuthCookie();
  return NextResponse.json({ ok: true });
}