"use client"

import Link from "next/link"
import { Star } from "lucide-react"
import { ImageWithFallback } from "./image-with-fallback"

interface MovieCardProps {
  movie?: {
    id: number
    title: string
    posterPath: string
    voteAverage: number
    releaseDate: string
  }
  id?: number
  title?: string
  posterPath?: string | null
  voteAverage?: number | null
  releaseDate?: string | null
}

export function MovieCard({ movie, id, title, posterPath, voteAverage, releaseDate }: MovieCardProps) {
  // Use either direct props or movie object props
  const movieId = id || movie?.id
  const movieTitle = title || movie?.title
  const moviePosterPath = posterPath || movie?.posterPath
  const movieVoteAverage = voteAverage || movie?.voteAverage
  const movieReleaseDate = releaseDate || movie?.releaseDate

  if (!movieId) return null

  return (
    <div className="group relative overflow-hidden rounded-lg bg-black/20 transition-all hover:scale-105">
      <Link
        href={`/movie/${movieId}`}
        onClick={() => {
          // Ensure we preserve navigation state
          if (typeof window !== "undefined") {
            const currentPath = window.location.pathname
            // If we're on the mood page, mark it explicitly for the back button
            if (currentPath.includes("/mood")) {
              sessionStorage.setItem("moviepal_return_to_mood", "true")
            }
          }
        }}
        className="group h-full w-full"
      >
        <div className="aspect-[2/3] w-full overflow-hidden">
          <ImageWithFallback
            movie={{
              id: movieId,
              posterPath: moviePosterPath || "/placeholder.svg",
            }}
            fill={true}
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

        <div className="absolute bottom-0 left-0 right-0 p-4 text-white opacity-0 transition-opacity group-hover:opacity-100">
          <h3 className="mb-1 text-lg font-bold line-clamp-1">{movieTitle || "Unknown Title"}</h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Star className="mr-1 h-4 w-4 text-yellow-400" />
              <span>{movieVoteAverage ? movieVoteAverage.toFixed(1) : "N/A"}</span>
            </div>
            <span className="text-sm text-gray-300">
              {movieReleaseDate ? new Date(movieReleaseDate).getFullYear() : "N/A"}
            </span>
          </div>
        </div>
      </Link>
    </div>
  )
}

export default MovieCard
