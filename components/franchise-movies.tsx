"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MovieCard } from "@/components/movie-card"
import { ChevronRight } from "lucide-react"

interface FranchiseMovie {
  id: number
  title: string
  posterPath: string | null
  releaseDate: string | null
  voteAverage: number | null
}

interface FranchiseMoviesProps {
  movieId: number
}

export default function FranchiseMovies({ movieId }: FranchiseMoviesProps) {
  const [franchiseData, setFranchiseData] = useState<{
    isFranchise: boolean
    franchiseName?: string
    franchiseMovies: FranchiseMovie[]
  } | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchFranchiseData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/movies/${movieId}/franchise`)

        if (!response.ok) {
          throw new Error("Failed to fetch franchise data")
        }

        const data = await response.json()
        setFranchiseData(data)
      } catch (err) {
        console.error("Error fetching franchise data:", err)
        setError("Failed to load franchise information")
      } finally {
        setLoading(false)
      }
    }

    if (movieId) {
      fetchFranchiseData()
    }
  }, [movieId])

  // Don't render anything if not a franchise or still loading with no data yet
  if ((!franchiseData || !franchiseData.isFranchise || franchiseData.franchiseMovies.length === 0) && !loading) {
    return null
  }

  return (
    <Card className="w-full mt-8">
      <CardContent className="p-6">
        {loading ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        ) : error ? (
          <div className="text-red-500 text-center">{error}</div>
        ) : franchiseData && franchiseData.isFranchise && franchiseData.franchiseMovies.length > 0 ? (
          <>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">More in the {franchiseData.franchiseName} Franchise</h2>
              {franchiseData.franchiseMovies.length > 4 && (
                <Button variant="ghost" className="flex items-center gap-1">
                  View All <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {franchiseData.franchiseMovies.slice(0, 5).map((movie) => (
                <MovieCard
                  key={movie.id}
                  id={movie.id}
                  title={movie.title}
                  posterPath={movie.posterPath}
                  releaseDate={movie.releaseDate}
                  voteAverage={movie.voteAverage}
                />
              ))}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
