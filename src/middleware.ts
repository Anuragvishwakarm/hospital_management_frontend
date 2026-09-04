import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("hms_access_token")?.value ||
    request.headers.get("authorization")?.replace("Bearer ", "");

  const isAuthPage = request.nextUrl.pathname.startsWith("/auth");
  const isDashboard = request.nextUrl.pathname.startsWith("/dashboard") ||
    request.nextUrl.pathname.startsWith("/receptionist") ||
    request.nextUrl.pathname.startsWith("/account");

  // Allow auth pages always
  if (isAuthPage) return NextResponse.next();

  // For now, let client-side handle auth redirect
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/receptionist/:path*", "/account/:path*"],
};
