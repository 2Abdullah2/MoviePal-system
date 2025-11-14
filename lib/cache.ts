type CacheItem<T> = {
  value: T
  expiry: number
}

class Cache {
  private cache: Map<string, CacheItem<any>> = new Map()

  get<T>(key: string): T | null {
    const item = this.cache.get(key)

    // Return null if item doesn't exist
    if (!item) return null

    // Return null if item has expired
    if (Date.now() > item.expiry) {
      this.cache.delete(key)
      return null
    }

    return item.value
  }

  set<T>(key: string, value: T, ttl: number): void {
    const expiry = Date.now() + ttl
    this.cache.set(key, { value, expiry })
  }

  delete(key: string): void {
    this.cache.delete(key)
  }

  clear(): void {
    this.cache.clear()
  }
}

// Export a singleton instance
export const cache = new Cache()
export const similarMoviesCache = new Cache()
