import { NextResponse, type NextRequest } from "next/server";

const protectedPrefixes = ["/admin", "/agents", "/dashboard", "/goals", "/interview-prep", "/lecture-assistant", "/settings", "/workspaces", "/api/v1"];
const apiPrefixes = ["/api/v1"];

export function middleware(request: NextRequest): NextResponse {
  const pathname = request.nextUrl.pathname;
  const protectedPath = protectedPrefixes.some((prefix) => pathname.startsWith(prefix));
  const isApi = apiPrefixes.some((prefix) => pathname.startsWith(prefix));
  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (!protectedPath) return response;
  const hasSession = request.cookies.get("better-auth.session_token")?.value ?? request.cookies.get("better-auth.session_token.0")?.value;
  if (hasSession) return response;
  if (isApi) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: response.headers });
  const loginUrl = new URL("/sign-in", request.url);
  loginUrl.searchParams.set("returnTo", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/agents/:path*",
    "/dashboard/:path*",
    "/goals/:path*",
    "/interview-prep/:path*",
    "/lecture-assistant/:path*",
    "/settings/:path*",
    "/workspaces/:path*",
    "/api/v1/:path*",
  ],
};
