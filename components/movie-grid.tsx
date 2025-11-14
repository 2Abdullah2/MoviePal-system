"use client"

import Link from "next/link"
import { ImageWithFallback } from "./image-with-fallback"

interface Movie {
  id: number | string
  title: string
  posterPath?: string
  releaseDate?: string
  voteAverage?: number
}

interface MovieGridProps {
  movies: Movie[]
  isLoading?: boolean
  className?: string
}

export function MovieGrid({ movies, isLoading = false, className = "" }: MovieGridProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!movies || !Array.isArray(movies) || movies.length === 0) {
    return <div className="text-center py-8 text-gray-400">No movies available to display.</div>
  }

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6 ${className}`}>
      {movies.map((movie) => {
        // More thorough validation of movie objects
        if (!movie) {
          console.warn("Null or undefined movie in grid")
          return null
        }

        // Ensure movie has a valid ID
        if (movie.id === undefined || movie.id === null) {
          console.warn("Movie missing ID:", movie)
          return null
        }

        // Convert ID to number if it's a string
        const movieId = typeof movie.id === "number" ? movie.id : Number.parseInt(movie.id as string, 10)

        // Skip rendering if ID is not valid
        if (isNaN(movieId) || movieId <= 0) {
          console.warn("Invalid movie ID:", movie.id)
          return null
        }

        return (
          <Link
            href={`/movie/${movieId}`}
            key={movieId}
            className="bg-gray-900 rounded-lg overflow-hidden transition-transform hover:scale-105 hover:shadow-xl"
          >
            <div className="aspect-[2/3] relative">
              <ImageWithFallback
                movie={{
                  id: movieId,
                  title: movie.title || "Unknown Title",
                  posterPath: movie.posterPath,
                }}
                className="object-cover"
                width={300}
                height={450}
              />
            </div>
            <div className="p-3">
              <h3 className="text-sm font-medium text-white truncate">{movie.title || "Unknown Title"}</h3>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-gray-400">
                  {movie.releaseDate && !isNaN(new Date(movie.releaseDate).getFullYear())
                    ? new Date(movie.releaseDate).getFullYear()
                    : "N/A"}
                </span>
                {movie.voteAverage !== undefined && !isNaN(movie.voteAverage) && (
                  <span className="text-xs font-medium bg-yellow-600/20 text-yellow-500 px-1.5 py-0.5 rounded">
                    ★ {movie.voteAverage.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
