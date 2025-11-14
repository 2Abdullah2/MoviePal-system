/**
 * Formats a movie poster URL based on the provided path
 * Handles different formats including TMDB paths, full URLs, and local paths
 * Provides a fallback for missing posters
 */
export function formatPosterUrl(posterPath: string | null | undefined, movieTitle?: string): string {
  // If no poster path is provided, return a placeholder
  if (!posterPath || posterPath === "null" || posterPath === "undefined") {
    return `/placeholder.svg?height=450&width=300&query=${encodeURIComponent(movieTitle || "movie poster")}`
  }

  // Check if the posterPath is a full URL
  if (posterPath.startsWith("http")) {
    return posterPath
  }

  // If it's a TMDB-style path (starts with /), use their image base URL
  if (posterPath.startsWith("/")) {
    return `https://image.tmdb.org/t/p/w500${posterPath}`
  }

  // For local paths or other formats, return as is
  return posterPath
}

/**
 * Formats a backdrop URL based on the provided path
 * Similar to formatPosterUrl but uses a larger size for backdrops
 */
export function formatBackdropUrl(backdropPath: string | null | undefined, movieTitle?: string): string {
  if (!backdropPath) {
    return `/placeholder.svg?height=600&width=1000&query=${encodeURIComponent(movieTitle || "movie backdrop")}`
  }

  // Check if the backdropPath is a full URL
  if (backdropPath.startsWith("http")) {
    return backdropPath
  }

  // If it's a TMDB-style path (starts with /), use their image base URL
  if (backdropPath.startsWith("/")) {
    return `https://image.tmdb.org/t/p/original${backdropPath}`
  }

  // For local paths or other formats, return as is
  return backdropPath
}

/**
 * Checks if a URL is safe to use
 */
export function isSafeUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch (e) {
    console.error("Invalid URL:", url)
    return false
  }
}
