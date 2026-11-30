import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

export function middleware(request: NextRequest) {
  const signedIn = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const path = request.nextUrl.pathname;

  // Izinkan akses langsung ke area admin agar client dapat langsung mengevaluasi sistem
  if (path.startsWith("/admin")) {
    return NextResponse.next();
  }

  // Checkout only requires a real Supabase login. When Supabase auth is not
  // configured (the current Neon-only setup), guests can order directly.
  const supabaseAuthConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (
    (path.startsWith("/account") ||
      (path === "/checkout" && supabaseAuthConfigured)) &&
    !signedIn
  ) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/checkout/:path*"],
};
