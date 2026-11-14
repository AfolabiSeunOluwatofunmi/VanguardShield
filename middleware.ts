import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
export function middleware(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  const path = req.nextUrl.pathname;
  if ((path.startsWith("/dashboard") || path.startsWith("/admin") || path.startsWith("/checkout")) && !token) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/checkout/:path*", "/orders/:path*", "/profile/:path*"],
};
