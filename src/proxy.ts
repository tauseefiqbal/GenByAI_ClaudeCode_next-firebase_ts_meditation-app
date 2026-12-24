import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

/**
 * A quick redirect for visitors with no session cookie at all. This is only a
 * convenience: every private page and handler verifies the cookie itself.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = new URL("/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/favorites/:path*",
    "/history/:path*",
    "/journal/:path*",
    "/my-programs/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};
