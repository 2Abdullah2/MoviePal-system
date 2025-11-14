"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { useUser } from "@/contexts/user-context"
import { useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Star, X, ArrowUpDown } from "lucide-react"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { useToast } from "@/hooks/use-toast"

interface RatedMovie {
  id: number
  title: string
  posterPath: string
  releaseDate: string
  voteAverage: number
  userRating: number
  ratingId: string
}

export default function RatingsPage() {
  const { user, isLoading: isUserLoading } = useUser()
  const [ratedMovies, setRatedMovies] = useState<RatedMovie[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [isUpdating, setIsUpdating] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClientComponentClient()
  const { toast } = useToast()
  const [imageError, setImageError] = useState(false)

  useEffect(() => {
    const fetchRatedMovies = async () => {
      // Only fetch if we're sure the user is logged in
      if (!user && !isUserLoading) {
        router.push("/login?redirect=ratings")
        return
      }

      // If still checking auth status, wait
      if (isUserLoading) return

      setIsLoading(true)
      try {
        console.log("Fetching user ratings...")

        // Get all ratings for the user with movie details
        const { data, error } = await supabase
          .from("ratings")
          .select(`
            rating_id,
            rating,
            date_rated,
            movie_id,
            movies (
              movie_id,
              movie_title,
              poster_path,
              release_date,
              vote_average
            )
          `)
          .eq("user_id", user.id)
          .order("rating", { ascending: sortOrder === "asc" })

        if (error) {
          console.error("Error fetching ratings:", error)
          throw new Error("Failed to fetch your ratings")
        }

        console.log("Ratings data:", data)

        // Transform the data to our format
        const transformedData: RatedMovie[] = data.map((item) => ({
          id: item.movie_id,
          title: item.movies.movie_title,
          posterPath: item.movies.poster_path,
          releaseDate: item.movies.release_date,
          voteAverage: item.movies.vote_average,
          userRating: item.rating,
          ratingId: item.rating_id,
        }))

        console.log("Transformed ratings data:", transformedData)
        setRatedMovies(transformedData)
      } catch (err) {
        console.error("Error in ratings page:", err)
        setError(err instanceof Error ? err.message : "Failed to load your ratings")
      } finally {
        setIsLoading(false)
      }
    }

    fetchRatedMovies()
  }, [user, isUserLoading, router, supabase, sortOrder])

  const handleToggleSortOrder = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
  }

  const handleUpdateRating = async (movieId: number, newRating: number) => {
    if (!user) return

    setIsUpdating(movieId.toString())
    try {
      // Update the rating in the database
      const { error } = await supabase
        .from("ratings")
        .update({ rating: newRating, date_rated: new Date().toISOString() })
        .eq("user_id", user.id)
        .eq("movie_id", movieId)

      if (error) throw error

      // Update local state
      setRatedMovies((prev) =>
        prev.map((movie) => (movie.id === movieId ? { ...movie, userRating: newRating } : movie)),
      )

      toast({
        title: "Rating updated",
        description: `You've updated your rating to ${newRating} stars`,
      })
    } catch (err) {
      console.error("Error updating rating:", err)
      toast({
        title: "Error",
        description: "Failed to update rating",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(null)
    }
  }

  const handleRemoveRating = async (ratingId: string, movieTitle: string) => {
    if (!user) return

    setIsUpdating(ratingId)
    try {
      // Delete the rating from the database
      const { error } = await supabase.from("ratings").delete().eq("rating_id", ratingId)

      if (error) throw error

      // Update local state
      setRatedMovies((prev) => prev.filter((movie) => movie.ratingId !== ratingId))

      toast({
        title: "Rating removed",
        description: `Your rating for "${movieTitle}" has been removed`,
      })
    } catch (err) {
      console.error("Error removing rating:", err)
      toast({
        title: "Error",
        description: "Failed to remove rating",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(null)
    }
  }

  // Format poster URL with fallback
  const getPosterUrl = (posterPath?: string, title?: string) => {
    if (!posterPath) {
      return `/placeholder.svg?height=300&width=200&query=${encodeURIComponent(title || "Movie poster")}`
    }

    if (posterPath.startsWith("http")) {
      return posterPath
    }

    if (posterPath.startsWith("/")) {
      return `https://image.tmdb.org/t/p/w500${posterPath}`
    }

    return posterPath
  }

  // If still checking auth status, show loading
  if (isUserLoading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container mx-auto px-4 py-20 flex justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
        </div>
      </div>
    )
  }

  // If not logged in, redirect
  if (!user && !isUserLoading) {
    router.push("/login?redirect=ratings")
    return null
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="container mx-auto px-4 py-16">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-white">My Ratings</h1>
          <Button onClick={handleToggleSortOrder} variant="outline" className="flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4" />
            Sort {sortOrder === "asc" ? "Low to High" : "High to Low"}
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-8 text-center">
            <h2 className="text-xl font-medium text-white mb-2">Error Loading Ratings</h2>
            <p className="text-red-400 mb-6">{error}</p>
            <Button onClick={() => window.location.reload()} className="bg-primary hover:bg-primary/90 text-white">
              Try Again
            </Button>
          </div>
        ) : ratedMovies.length === 0 ? (
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-8 text-center">
            <h2 className="text-xl font-medium text-white mb-2">No rated movies yet</h2>
            <p className="text-gray-400 mb-6">
              You haven't rated any movies yet. Start rating movies to see them here.
            </p>
            <Button onClick={() => router.push("/rate-movies")} className="bg-primary hover:bg-primary/90 text-white">
              Rate Movies
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ratedMovies.map((movie) => (
              <div key={movie.id} className="bg-gray-800/40 border border-gray-700 rounded-lg overflow-hidden flex">
                <Link href={`/movie/${movie.id}`} className="w-24 h-36 relative flex-shrink-0">
                  <Image
                    src={getPosterUrl(movie.posterPath, movie.title) || "/placeholder.svg"}
                    alt={movie.title}
                    fill
                    className="object-cover"
                    onError={() => setImageError(true)}
                  />
                </Link>
                <div className="p-4 flex-1">
                  <Link href={`/movie/${movie.id}`} className="text-lg font-medium text-white hover:text-primary">
                    {movie.title}
                  </Link>

                  <div className="mt-2 text-sm text-gray-400">
                    {movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : "Unknown year"}
                  </div>

                  <div className="mt-3 flex items-center">
                    <div className="flex mr-4">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => handleUpdateRating(movie.id, star)}
                          disabled={isUpdating === movie.id.toString()}
                          className={`transition-all ${isUpdating === movie.id.toString() ? "opacity-50" : "hover:scale-110"}`}
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= movie.userRating ? "fill-yellow-400 text-yellow-400" : "text-gray-400"
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-gray-400 hover:text-red-500"
                      onClick={() => handleRemoveRating(movie.ratingId, movie.title)}
                      disabled={isUpdating === movie.ratingId}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
