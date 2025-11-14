/**
 * Server-only utilities for API routes
 * This file should ONLY be used in API routes
 */

import { cookies } from "next/headers"
import type { ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies"

/**
 * Create a cookie getter function for Supabase
 */
export function createCookieGetter() {
  // Get cookies from the request
  const cookieStore = cookies()

  // Return a function that can be used by Supabase
  return () => {
    return Object.fromEntries(cookieStore.getAll().map((cookie) => [cookie.name, cookie.value]))
  }
}

/**
 * Get all cookies as an object
 */
export function getAllCookies(): Record<string, string> {
  try {
    const cookieStore = cookies()
    return Object.fromEntries(cookieStore.getAll().map((cookie) => [cookie.name, cookie.value]))
  } catch (error) {
    console.error("Error getting all cookies:", error)
    return {}
  }
}

/**
 * Get a specific cookie value
 */
export function getCookieValue(name: string): string | undefined {
  try {
    const cookieStore = cookies()
    return cookieStore.get(name)?.value
  } catch (error) {
    console.error(`Error getting cookie ${name}:`, error)
    return undefined
  }
}

/**
 * Get the cookie store
 */
export function getCookieStore(): ReadonlyRequestCookies {
  return cookies()
}
