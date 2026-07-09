import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const PROTECTED = ["/dashboard", "/tailor", "/resumes", "/profile", "/settings", "/upgrade", "/onboarding"];
const ADMIN_ROUTES = ["/admin"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirect signed-in users away from the landing page
  if (pathname === "/") {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (token) return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Admin routes: require role === "admin" stored in JWT
  if (ADMIN_ROUTES.some((p) => pathname.startsWith(p)) && pathname !== "/admin/login") {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || (token as any).role !== "admin") {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next();

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signIn);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/tailor/:path*",
    "/resumes/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/upgrade/:path*",
    "/onboarding/:path*",
    "/admin/:path*",
  ],
};
