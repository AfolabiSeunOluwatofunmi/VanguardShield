import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// ============================================================
// Middleware - Protects dashboard + creator APIs, allows public pages
// Public: /, /login, /register, /watch, /api/auth/*, checkout, webhook
// Public buyer: /api/videos/stream (auth = ?token=<license> in route)
// Protected: /dashboard/*, /api/videos/* (except stream), /api/auth/me, /api/earnings
// Cookie checked: vanguard_token (set by login + register)
// ============================================================

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/api/auth/login",
  "/api/auth/register",
  "/api/checkout",
  "/api/paystack/webhook",
  "/watch",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Buyer stream: authenticated by ?token=<license> inside the stream
  // route itself (device-bound, re-validated every request).
  // Middleware must NOT require creator JWT (vanguard_token) here.
  if (pathname === "/api/videos/stream") return NextResponse.next();

  const isPublic = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
  if (isPublic) return NextResponse.next();

  const token =
    request.cookies.get("vanguard_token")?.value ||
    request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) {
    if (pathname.startsWith("/api/"))
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const loginUrl = new URL("/login", request.url);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("vanguard_token");
    return response;
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/videos/:path*",
    "/api/auth/me",
    "/api/earnings",
  ],
};