"use client"

import { useState, useEffect } from "react"
import { MovieCard } from "@/components/movie-card"

interface Movie {
  id: number
  title: string
  posterPath: string
  releaseDate: string
  voteAverage: number
}

interface SimilarMoviesProps {
  movieId: number
  movieTitle?: string
}

export function SimilarMovies({ movieId, movieTitle }: SimilarMoviesProps) {
  const [movies, setMovies] = useState<Movie[]>([])
  const [franchiseMovies, setFranchiseMovies] = useState<Movie[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchSimilarMovies = async () => {
      if (!movieId) return

      try {
        setIsLoading(true)
        setError(null)

        // Add a cache-busting parameter
        const cacheBuster = new Date().getTime()
        const endpoint = `/api/movies/${movieId}/similar?_=${cacheBuster}`

        const response = await fetch(endpoint, {
          headers: {
            "Cache-Control": "no-cache",
          },
        })

        // Even if we get a non-200 response, try to parse the JSON
        const data = await response.json().catch(() => ({ movies: [] }))

        if (!response.ok) {
          throw new Error("Failed to fetch similar movies")
        }

        // Handle both response formats (array or {movies: array})
        let moviesArray: Movie[] = []
        if (Array.isArray(data)) {
          moviesArray = data
        } else if (data && Array.isArray(data.movies)) {
          moviesArray = data.movies
        } else {
          console.error("Invalid response format:", data)
          setMovies([])
          setError("Invalid response format")
          setIsLoading(false)
          return
        }

        setMovies(moviesArray)

        // Also fetch franchise movies if available
        try {
          const franchiseResponse = await fetch(`/api/movies/${movieId}/franchise?_=${cacheBuster}`, {
            headers: {
              "Cache-Control": "no-cache",
            },
          })

          if (franchiseResponse.ok) {
            const franchiseData = await franchiseResponse.json()

            // Handle both response formats
            let franchiseArray: Movie[] = []
            if (Array.isArray(franchiseData)) {
              franchiseArray = franchiseData
            } else if (franchiseData && Array.isArray(franchiseData.movies)) {
              franchiseArray = franchiseData.movies
            }

            // Filter out the current movie
            franchiseArray = franchiseArray.filter((movie) => movie.id !== movieId)

            if (franchiseArray.length > 0) {
              setFranchiseMovies(franchiseArray)
            }
          }
        } catch (franchiseError) {
          console.error("Error fetching franchise movies:", franchiseError)
          // Don't set an error state, just log it - this is a supplementary feature
        }
      } catch (error) {
        console.error("Error fetching similar movies:", error)
        setError(error instanceof Error ? error.message : "Unknown error")
        setMovies([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchSimilarMovies()
  }, [movieId, movieTitle])

  if (isLoading) {
    return (
      <section className="py-8">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold mb-8">Similar Movies</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-10">
            {[...Array(20)].map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-gray-800 animate-pulse rounded-lg"></div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    console.error("Error in SimilarMovies component:", error)
  }

  // If we have franchise movies, show them in a separate section
  const showFranchiseSection = franchiseMovies.length > 0

  // If we have no movies at all, return null
  if (movies.length === 0 && franchiseMovies.length === 0) {
    return null
  }

  return (
    <>
      {showFranchiseSection && (
        <section className="py-8">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold mb-8">More in this Franchise</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-10">
              {franchiseMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          </div>
        </section>
      )}

      {movies.length > 0 && (
        <section className="py-8">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold mb-8">Similar Movies</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-10">
              {movies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
