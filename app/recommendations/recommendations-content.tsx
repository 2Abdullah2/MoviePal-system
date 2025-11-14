"use client"

import { useState, useEffect } from "react"
import { MovieGrid } from "@/components/movie-grid"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"
import { useRouter } from "next/navigation"

interface RecommendationsContentProps {
  userId: string
}

export default function RecommendationsContent({ userId }: RecommendationsContentProps) {
  const [movies, setMovies] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const fetchRecommendations = async () => {
      setIsLoading(true)
      setError(null)

      try {
        // Use the personalized recommendations endpoint
        const response = await fetch(`/api/recommendations/personalized?userId=${userId}`)

        if (!response.ok) {
          throw new Error(`Error fetching recommendations: ${response.status}`)
        }

        const data = await response.json()
        setMovies(data.movies || [])
      } catch (err) {
        console.error("Failed to fetch recommendations:", err)
        setError("Failed to load recommendations. Please try again later.")

        // Fallback to popular movies
        try {
          const fallbackResponse = await fetch("/api/movies")
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json()
            setMovies(fallbackData || [])
            setError(null) // Clear error if fallback succeeds
          }
        } catch (fallbackErr) {
          console.error("Fallback fetch failed:", fallbackErr)
        }
      } finally {
        setIsLoading(false)
      }
    }

    if (userId) {
      fetchRecommendations()
    }
  }, [userId])

  const handleRefresh = () => {
    router.refresh()
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
        {Array(10)
          .fill(0)
          .map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-gray-800 rounded-lg animate-pulse"></div>
          ))}
      </div>
    )
  }

  if (error && movies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-red-400 mb-4">{error}</p>
        <Button onClick={handleRefresh} variant="outline" className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4" />
          Try Again
        </Button>
      </div>
    )
  }

  if (movies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-gray-400 mb-4">
          No recommendations found. Try rating more movies to get personalized recommendations.
        </p>
        <Button onClick={() => router.push("/rate-movies")} variant="default">
          Rate Movies
        </Button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">{error ? "Popular Movies" : "Your Personalized Picks"}</h2>
        <Button onClick={handleRefresh} variant="outline" size="sm" className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>
      <MovieGrid movies={movies} />
      {error && (
        <div className="mt-4 p-4 bg-red-900/20 border border-red-900/50 rounded-md">
          <p className="text-red-400 text-sm">
            Note: Showing popular movies because there was an error loading your personalized recommendations.
          </p>
        </div>
      )}
    </div>
  )
}
