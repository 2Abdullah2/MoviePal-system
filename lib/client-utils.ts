// Client-safe utilities
export function parseAuthHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }
  return authHeader.substring(7)
}

export function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin
  }
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
}

export function parseCookies(cookieString: string): Record<string, string> {
  const cookies: Record<string, string> = {}

  if (!cookieString) {
    return cookies
  }

  cookieString.split(";").forEach((cookie) => {
    const parts = cookie.split("=")
    const name = parts[0].trim()
    const value = parts.slice(1).join("=").trim()

    if (name && value) {
      cookies[name] = decodeURIComponent(value)
    }
  })

  return cookies
}

export function getBrowserCookie(name: string): string | undefined {
  if (typeof window === "undefined") {
    return undefined
  }

  const cookies = parseCookies(document.cookie)
  return cookies[name]
}

export function setBrowserCookie(
  name: string,
  value: string,
  options: {
    expires?: Date
    path?: string
    domain?: string
    secure?: boolean
    sameSite?: "strict" | "lax" | "none"
  } = {},
): void {
  if (typeof window === "undefined") {
    return
  }

  let cookie = `${name}=${encodeURIComponent(value)}`

  if (options.expires) {
    cookie += `; expires=${options.expires.toUTCString()}`
  }

  if (options.path) {
    cookie += `; path=${options.path}`
  }

  if (options.domain) {
    cookie += `; domain=${options.domain}`
  }

  if (options.secure) {
    cookie += "; secure"
  }

  if (options.sameSite) {
    cookie += `; samesite=${options.sameSite}`
  }

  document.cookie = cookie
}

export function removeBrowserCookie(name: string, path = "/"): void {
  if (typeof window === "undefined") {
    return
  }

  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path}`
}
