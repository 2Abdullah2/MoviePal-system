"use client"

import { useState, useEffect } from "react"
import { ArrowLeft } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { MovieDetails } from "@/components/movie-details"
import { SimilarMovies } from "@/components/similar-movies"
import FranchiseMovies from "@/components/franchise-movies"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

interface Movie {
  id: number
  title: string
  overview: string
  posterPath: string
  backdropPath?: string
  releaseDate: string
  voteAverage: number
  voteCount: number
  genres: string[]
  director: string
  actors: string[]
  positiveAffect?: number
  negativeAffect?: number
}

export default function MoviePage({ params }: { params: { id: string } }) {
  const [movie, setMovie] = useState<Movie | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasFranchise, setHasFranchise] = useState(false)
  const router = useRouter()

  // Add near the top of the component function:
  const handleBackClick = () => {
    // Check if we should go back to the mood page
    if (typeof window !== "undefined") {
      const shouldReturnToMood = sessionStorage.getItem("moviepal_return_to_mood") === "true"

      if (shouldReturnToMood) {
        // Clear the flag and navigate back to mood page
        sessionStorage.removeItem("moviepal_return_to_mood")
        router.push("/mood")
        return
      }
    }

    // Default back behavior
    window.history.back()
  }

  useEffect(() => {
    const fetchMovie = async () => {
      try {
        setIsLoading(true)
        setError(null)

        const response = await fetch(`/api/movies/${params.id}`)

        if (!response.ok) {
          throw new Error("Failed to fetch movie details")
        }

        const data = await response.json()
        setMovie(data)
      } catch (err) {
        console.error("Error fetching movie:", err)
        setError("Failed to load movie details")
      } finally {
        setIsLoading(false)
      }
    }

    const checkFranchise = async () => {
      try {
        const response = await fetch(`/api/movies/${params.id}/franchise`)
        if (response.ok) {
          const data = await response.json()
          setHasFranchise(data && data.length > 0)
        }
      } catch (err) {
        console.error("Error checking franchise:", err)
        setHasFranchise(false)
      }
    }

    if (params.id) {
      fetchMovie()
      checkFranchise()
    }
  }, [params.id])

  return (
    <div className="min-h-screen bg-black">
      <Navbar />
      <div className="sticky top-16 z-10 p-4">
        <Button variant="ghost" className="mr-4 text-gray-400 hover:text-white" onClick={handleBackClick}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin h-10 w-10 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : error ? (
        <div className="container mx-auto px-4 py-20">
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-500">{error}</div>
        </div>
      ) : movie ? (
        <>
          <MovieDetails movie={movie} />

          {/* Only show franchise movies if they exist */}
          {hasFranchise && (
            <div className="container mx-auto px-4">
              <FranchiseMovies movieId={movie.id} />
            </div>
          )}

          <SimilarMovies movieId={movie.id} movieTitle={movie.title} />
        </>
      ) : null}
    </div>
  )
}
