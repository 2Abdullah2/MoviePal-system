// Server-only API header utilities
import { cookies, headers } from "next/headers"
import type { ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies"

export function getApiCookies() {
  const cookieStore = cookies()

  return {
    get: (name: string) => cookieStore.get(name),
    getAll: () => cookieStore.getAll(),
    has: (name: string) => cookieStore.has(name),
  }
}

export function createCookieGetter() {
  return {
    get: (_name: string) => undefined,
    getAll: () => [] as { name: string; value: string }[],
  } as ReadonlyRequestCookies
}

export function getUserAgent(): string | null {
  return headers().get("user-agent")
}

export function getHeaderValue(name: string): string | null {
  return headers().get(name)
}

export function getRequestIp(): string | null {
  return headers().get("x-forwarded-for") || headers().get("x-real-ip") || null
}

export function getAuthHeader(request?: Request) {
  if (!request) return null
  return request.headers.get("authorization")
}
