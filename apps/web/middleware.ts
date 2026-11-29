import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

function isAuthEntry(path: string) {
  return path === "/auth" || (path.startsWith("/auth/") && !path.startsWith("/auth/reset"));
}

function isDashboard(path: string) {
  return path === "/dashboard" || path.startsWith("/dashboard/");
}

export function middleware(req: NextRequest) {
  const token = getSessionCookie(req);
  const path = req.nextUrl.pathname;

  if (isAuthEntry(path) && token) {
    const url = new URL("/dashboard", req.url);
    url.searchParams.set("notice", "already-logged-in");
    return NextResponse.redirect(url);
  }

  if (isDashboard(path) && !token) {
    return NextResponse.redirect(new URL("/auth", req.url));
  }

  return NextResponse.next();
}

export const config = { matcher: ["/dashboard", "/dashboard/:path*", "/auth", "/auth/:path*"] };
