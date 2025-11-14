"use client"

import { useState, useEffect } from "react"
import { MovieCard } from "@/components/movie-card"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"
import { useUser } from "@/contexts/user-context"

interface Movie {
  id: number
  title: string
  posterPath: string
  voteAverage: number
  releaseDate: string
  source?: string
}

// Fallback movies in case the API fails
const fallbackMovies: Movie[] = [
  {
    id: 1,
    title: "The Shawshank Redemption",
    posterPath: "/hope-in-the-yard.png",
    voteAverage: 9.3,
    releaseDate: "1994-09-23",
  },
  {
    id: 2,
    title: "The Godfather",
    posterPath: "/shadowy-figure-office.png",
    voteAverage: 9.2,
    releaseDate: "1972-03-24",
  },
  {
    id: 3,
    title: "The Dark Knight",
    posterPath: "/Gotham Guardian.png",
    voteAverage: 9.0,
    releaseDate: "2008-07-18",
  },
  {
    id: 4,
    title: "Pulp Fiction",
    posterPath: "/briefcase-glow.png",
    voteAverage: 8.9,
    releaseDate: "1994-10-14",
  },
]

export function FeaturedMovies() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [useFallback, setUseFallback] = useState(false)
  const { user } = useUser()

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        setIsLoading(true)
        setError(null)
        setUseFallback(false)

        // Determine which API endpoint to use based on authentication status
        const endpoint = user ? "/api/recommendations/personalized" : "/api/movies?sort=popularity.desc&limit=12"

        console.log(`Fetching movies from ${endpoint}${user ? " for user " + user.id : ""}`)

        // Fetch movies with a timeout
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

        const headers: HeadersInit = {}
        if (user?.id) {
          headers["x-user-id"] = user.id
        }

        const response = await fetch(endpoint, {
          signal: controller.signal,
          headers,
        }).catch((err) => {
          if (err.name === "AbortError") {
            throw new Error("Request timed out")
          }
          throw err
        })

        clearTimeout(timeoutId)

        if (!response.ok) {
          let errorMessage = `Failed to fetch movies: ${response.status} ${response.statusText}`
          try {
            const errorData = await response.json()
            if (errorData && errorData.error) {
              errorMessage = `${errorMessage} - ${errorData.error}`
            }
          } catch (parseError) {
            console.error("Failed to parse error response:", parseError)
          }
          throw new Error(errorMessage)
        }

        const data = await response.json()

        // Handle different response formats
        const moviesArray = data.movies || data || []

        if (!Array.isArray(moviesArray) || moviesArray.length === 0) {
          console.warn("No movies returned from API, using fallback data")
          setUseFallback(true)
          setMovies(fallbackMovies)
          return
        }

        // Transform the data to match our interface
        const transformedMovies = moviesArray.map((movie: any) => ({
          id: movie.id || movie.movie_id,
          title: movie.title || movie.movie_title,
          posterPath:
            movie.posterPath ||
            movie.poster_path ||
            `/placeholder.svg?height=300&width=200&query=${encodeURIComponent(movie.title || movie.movie_title || "Movie")}`,
          voteAverage: movie.voteAverage || movie.vote_average || 0,
          releaseDate: movie.releaseDate || movie.release_date || "",
          source: movie.source || "trending",
        }))

        setMovies(transformedMovies || [])
      } catch (error) {
        console.error("Error fetching movies:", error)
        setError(error instanceof Error ? error.message : "Failed to load movies")

        // Use fallback data on error
        console.warn("Using fallback movie data due to API error")
        setUseFallback(true)
        setMovies(fallbackMovies)
      } finally {
        setIsLoading(false)
      }
    }

    fetchMovies()
  }, [user])

  // Scroll functionality for the movie carousel
  const scrollLeft = () => {
    const container = document.getElementById("featured-movies-container")
    if (container) {
      container.scrollBy({ left: -300, behavior: "smooth" })
    }
  }

  const scrollRight = () => {
    const container = document.getElementById("featured-movies-container")
    if (container) {
      container.scrollBy({ left: 300, behavior: "smooth" })
    }
  }

  // If there's an error but we're using fallback data, don't show the error
  if (error && !useFallback) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      </section>
    )
  }

  // If we have no movies and we're not using fallback data, don't render
  if (movies.length === 0 && !isLoading && !useFallback) {
    return null
  }

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl md:text-3xl font-bold text-white">
            {user ? "Recommended For You" : "Trending Movies"}
          </h2>
          {useFallback && <span className="text-sm text-gray-400">(Using sample data)</span>}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : (
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full h-10 w-10"
              onClick={scrollLeft}
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>

            <div
              id="featured-movies-container"
              className="flex overflow-x-auto space-x-4 pb-4 scrollbar-hide"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {movies.map((movie) => (
                <div key={movie.id} className="flex-none w-[180px] md:w-[200px]">
                  <MovieCard movie={movie} />
                </div>
              ))}
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full h-10 w-10"
              onClick={scrollRight}
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
