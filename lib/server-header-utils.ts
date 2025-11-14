// Server-only header utilities
import { cookies, headers } from "next/headers"

export function getServerCookies() {
  return cookies()
}

export function getServerHeaders() {
  return headers()
}

export function getServerCookieValue(name: string): string | undefined {
  try {
    const cookieStore = getServerCookies()
    return cookieStore.get(name)?.value
  } catch (error) {
    console.error(`Error getting cookie ${name}:`, error)
    return undefined
  }
}

export function getServerHeaderValue(name: string): string | null {
  try {
    const headersList = getServerHeaders()
    return headersList.get(name)
  } catch (error) {
    console.error(`Error getting header ${name}:`, error)
    return null
  }
}

export function parseAuthHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }
  return authHeader.substring(7)
}

export function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
}
