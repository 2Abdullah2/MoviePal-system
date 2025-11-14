// Client-safe header utilities
export {
  parseAuthHeader,
  getBaseUrl,
  getClientCookie,
} from "./client-header-utils"

// Empty implementations for backward compatibility
export function getCookiesSafe() {
  return {
    get: () => undefined,
    getAll: () => [],
    has: () => false,
  }
}

export function getHeadersSafe() {
  return {
    get: () => null,
    has: () => false,
    entries: () => [][Symbol.iterator](),
    forEach: () => {},
    keys: () => [][Symbol.iterator](),
    values: () => [][Symbol.iterator](),
  }
}

export function getCookieValue() {
  return undefined
}

export function getHeaderValue() {
  return null
}
