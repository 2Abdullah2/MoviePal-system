"use client"

// Client-side API utilities that don't depend on server-only modules

/**
 * Fetch movies from the API
 */
export async function fetchMovies(params: URLSearchParams) {
  try {
    const response = await fetch(`/api/movies/search?${params.toString()}`)
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    console.error("Error fetching movies:", error)
    return {
      movies: [],
      page: 1,
      totalPages: 0,
      totalResults: 0,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

/**
 * Fetch genres from the API
 */
export async function fetchGenres() {
  try {
    const response = await fetch("/api/genres")
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }
    const data = await response.json()
    return data.genres || []
  } catch (error) {
    console.error("Error fetching genres:", error)
    return []
  }
}

/**
 * Fetch search suggestions from the API
 */
export async function fetchSearchSuggestions(query: string) {
  if (!query || query.length < 2) {
    return { suggestions: [], didYouMean: null }
  }

  try {
    const response = await fetch(`/api/search/autocomplete?query=${encodeURIComponent(query)}`)
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    console.error("Error fetching search suggestions:", error)
    return { suggestions: [], didYouMean: null }
  }
}
