import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

// Next.js 16: file ini menggantikan middleware.ts (konvensi baru "proxy").
// Ini lapisan pertama saja; setiap halaman, server action, dan API tetap memeriksa peran sendiri.
export default withAuth(
  function proxy(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;
    const userRole = token?.role as string | undefined;

    // Akun dengan password sementara wajib menggantinya sebelum membuka portal
    if (token?.mustChangePassword && !path.startsWith("/account/change-password")) {
      return NextResponse.redirect(new URL("/account/change-password", req.url));
    }

    if (path.startsWith("/admin") && userRole !== "admin") {
      return NextResponse.redirect(new URL("/login?error=Unauthorized", req.url));
    }
    if (path.startsWith("/owner") && userRole !== "owner") {
      return NextResponse.redirect(new URL("/login?error=Unauthorized", req.url));
    }
    if (path.startsWith("/client") && userRole !== "client") {
      return NextResponse.redirect(new URL("/login?error=Unauthorized", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: ["/admin/:path*", "/owner/:path*", "/client/:path*", "/account/:path*"],
};
