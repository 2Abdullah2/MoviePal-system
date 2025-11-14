import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  // Add debug logging to help diagnose the issue
  console.log("Middleware running for path:", request.nextUrl.pathname)

  const response = NextResponse.next()

  // Skip authentication for /admin-bypass and /admin-login
  if (request.nextUrl.pathname.startsWith("/admin-bypass") || request.nextUrl.pathname.startsWith("/admin-login")) {
    console.log("Skipping authentication for /admin-bypass or /admin-login")
    return response
  }

  // Skip authentication for /admin routes
  if (request.nextUrl.pathname.startsWith("/admin")) {
    console.log("Skipping authentication for /admin routes")
    return response
  }

  return response
}

// Apply matcher only to non-admin routes
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
