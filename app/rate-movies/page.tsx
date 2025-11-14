"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Star, ChevronLeft, AlertCircle, LogIn, Heart, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Navbar } from "@/components/navbar"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { useToast } from "@/hooks/use-toast"
import { useUser } from "@/contexts/user-context"

interface Movie {
  id: number
  title: string
  posterPath: string
  overview?: string
  releaseDate: string
  voteAverage: number
}

export default function RateMoviesPage() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [authStatus, setAuthStatus] = useState<"loading" | "authenticated" | "unauthenticated">("loading")
  const [userId, setUserId] = useState<string | null>(null)
  const [hoverRating, setHoverRating] = useState<number>(0)
  const [lastRatedMovieId, setLastRatedMovieId] = useState<number | null>(null)
  const [isFavorite, setIsFavorite] = useState(false)
  const [isInWatchlist, setIsInWatchlist] = useState(false)
  const [isUpdatingList, setIsUpdatingList] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClientComponentClient()
  const { toast } = useToast()
  const { user } = useUser()

  // Check authentication status and get user ID
  useEffect(() => {
    const checkAuthAndGetUserId = async () => {
      try {
        // First check if user is already available from context
        if (user?.id) {
          console.log("User found in context:", user.id)
          setUserId(user.id)
          setAuthStatus("authenticated")
          return
        }

        // If not in context, check Supabase session
        const { data, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          console.error("Session error:", sessionError)
          setAuthStatus("unauthenticated")
          return
        }

        if (!data.session?.user?.id) {
          console.log("No authenticated session found")
          setAuthStatus("unauthenticated")
          return
        }

        console.log("User found in session:", data.session.user.id)
        setUserId(data.session.user.id)
        setAuthStatus("authenticated")
      } catch (error) {
        console.error("Auth check error:", error)
        setAuthStatus("unauthenticated")
      }
    }

    checkAuthAndGetUserId()
  }, [user, supabase])

  // Fetch movies once authenticated and userId is available
  useEffect(() => {
    // Only proceed if authentication check is complete and user ID is available
    if (authStatus !== "authenticated" || !userId) return

    fetchMovies()
  }, [authStatus, userId])

  // Check if current movie is in favorites/watchlist when currentIndex changes
  useEffect(() => {
    const checkUserLists = async () => {
      if (!userId || !movies.length || currentIndex >= movies.length) return

      const currentMovie = movies[currentIndex]

      try {
        // Check if movie is in favorites
        const { data: favoriteData } = await supabase
          .from("favorites")
          .select("favorite_id")
          .eq("user_id", userId)
          .eq("movie_id", currentMovie.id)
          .single()

        setIsFavorite(!!favoriteData)

        // Check if movie is in watchlist
        const { data: watchlistData } = await supabase
          .from("watchlist")
          .select("watchlist_id")
          .eq("user_id", userId)
          .eq("movie_id", currentMovie.id)
          .single()

        setIsInWatchlist(!!watchlistData)

        // Check if movie has been rated by the user
        const { data: ratingData } = await supabase
          .from("ratings")
          .select("rating")
          .eq("user_id", userId)
          .eq("movie_id", currentMovie.id)
          .single()

        if (ratingData) {
          setHoverRating(ratingData.rating)
        } else {
          setHoverRating(0)
        }
      } catch (error) {
        console.error("Error checking user lists:", error)
      }
    }

    checkUserLists()
  }, [userId, currentIndex, movies, supabase])

  // Function to fetch movies - can be called multiple times
  const fetchMovies = async (afterId = null) => {
    try {
      setIsLoading(true)
      setError(null)

      console.log("Fetching movies for user:", userId)
      if (afterId) {
        console.log("Fetching movies after ID:", afterId)
      }

      // Fetch rated movies
      const { data: ratedMovies, error: ratingsError } = await supabase
        .from("ratings")
        .select("movie_id")
        .eq("user_id", userId)

      if (ratingsError) {
        console.error("Error fetching ratings:", ratingsError)
        throw new Error("Failed to fetch your rated movies")
      }

      // Fetch favorites
      const { data: favoriteMovies, error: favoritesError } = await supabase
        .from("favorites")
        .select("movie_id")
        .eq("user_id", userId)

      if (favoritesError) {
        console.error("Error fetching favorites:", favoritesError)
        throw new Error("Failed to fetch your favorite movies")
      }

      // Fetch watchlist
      const { data: watchlistMovies, error: watchlistError } = await supabase
        .from("watchlist")
        .select("movie_id")
        .eq("user_id", userId)

      if (watchlistError) {
        console.error("Error fetching watchlist:", watchlistError)
        throw new Error("Failed to fetch your watchlist")
      }

      // Combine all movie IDs to exclude
      const ratedIds = ratedMovies?.map((item) => item.movie_id) || []
      const favoriteIds = favoriteMovies?.map((item) => item.movie_id) || []
      const watchlistIds = watchlistMovies?.map((item) => item.movie_id) || []

      // Combine all IDs to exclude
      const excludeIds = [...new Set([...ratedIds, ...favoriteIds, ...watchlistIds])]

      console.log(
        `User has rated ${ratedIds.length} movies, has ${favoriteIds.length} favorites, and ${watchlistIds.length} in watchlist`,
      )
      console.log(`Excluding a total of ${excludeIds.length} movies`)

      // Query to get movies that are not rated, not in favorites, and not in watchlist
      let query = supabase.from("movies").select(`
        movie_id,
        movie_title,
        poster_path,
        overview,
        release_date,
        vote_average
      `)

      // Exclude movies if any
      if (excludeIds.length > 0) {
        query = query.not("movie_id", "in", `(${excludeIds.join(",")})`)
      }

      // If we're fetching after a specific ID
      if (afterId) {
        query = query.gt("movie_id", afterId)
      }

      // Get movies to rate
      const { data: movieData, error: moviesError } = await query.order("movie_id").limit(20)

      if (moviesError) {
        console.error("Error fetching movies:", moviesError)
        throw new Error("Failed to fetch movies")
      }

      if (!movieData || movieData.length === 0) {
        console.log("No unrated movies found")
        setMovies([])
      } else {
        console.log(`Found ${movieData.length} movies to rate`)
        const newMovies = movieData.map((movie) => ({
          id: movie.movie_id,
          title: movie.movie_title,
          posterPath: movie.poster_path,
          overview: movie.overview,
          releaseDate: movie.release_date,
          voteAverage: movie.vote_average,
        }))

        // If we're loading more, append to existing movies
        if (afterId) {
          setMovies(newMovies)
        } else {
          setMovies(newMovies)
        }

        // Reset current index when loading new movies
        setCurrentIndex(0)
      }
    } catch (error) {
      console.error("Error:", error)
      setError(error instanceof Error ? error.message : "An unknown error occurred")
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }

  const handleRate = async (rating: number) => {
    if (!userId || currentIndex >= movies.length) return

    const movie = movies[currentIndex]
    setIsSubmitting(true)

    try {
      console.log(`Submitting rating ${rating} for movie ${movie.id}`)

      // Check if the movie is already rated
      const { data: existingRating } = await supabase
        .from("ratings")
        .select("rating_id")
        .eq("user_id", userId)
        .eq("movie_id", movie.id)
        .single()

      if (existingRating) {
        // Update existing rating
        const { error: updateError } = await supabase
          .from("ratings")
          .update({ rating: rating, date_rated: new Date().toISOString() })
          .eq("rating_id", existingRating.rating_id)

        if (updateError) {
          console.error("Rating update error:", updateError)
          throw new Error("Failed to update rating")
        }
      } else {
        // Insert new rating
        const { error: ratingError } = await supabase.from("ratings").insert({
          user_id: userId,
          movie_id: movie.id,
          rating: rating,
        })

        if (ratingError) {
          console.error("Rating error:", ratingError)
          throw new Error("Failed to submit rating")
        }
      }

      console.log("Rating submitted successfully")
      setLastRatedMovieId(movie.id)

      // Show toast notification
      toast({
        title: "Rating Submitted",
        description: `You rated ${movie.title} ${rating} out of 5 stars`,
      })

      // Move to next movie
      setCurrentIndex((prev) => prev + 1)
      // Reset states for the next movie
      setIsFavorite(false)
      setIsInWatchlist(false)
    } catch (error) {
      console.error("Error submitting rating:", error)
      setError("Failed to submit rating. Please try again.")
    } finally {
      setIsSubmitting(false)
      setHoverRating(0) // Reset hover state after rating
    }
  }

  const handleSkip = () => {
    setCurrentIndex((prev) => prev + 1)
    setHoverRating(0) // Reset hover state after skipping
    // Reset states for the next movie
    setIsFavorite(false)
    setIsInWatchlist(false)
  }

  const handleGoBack = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1)
    } else {
      router.back()
    }
    setHoverRating(0) // Reset hover state after going back
  }

  const handleLoadMoreMovies = async () => {
    if (!userId) return

    setIsLoadingMore(true)
    // Use the last movie ID as the starting point for the next batch
    const lastMovieId = lastRatedMovieId || (movies.length > 0 ? movies[movies.length - 1].id : null)
    await fetchMovies(lastMovieId)
  }

  // Handle login redirect
  const handleLogin = () => {
    router.push("/login?redirect=/rate-movies")
  }

  // Handle adding to favorites
  const handleToggleFavorite = async () => {
    if (!userId || currentIndex >= movies.length) return

    const movie = movies[currentIndex]
    setIsUpdatingList("favorite")

    try {
      if (isFavorite) {
        // Remove from favorites
        const { error } = await supabase.from("favorites").delete().eq("user_id", userId).eq("movie_id", movie.id)

        if (error) throw error

        setIsFavorite(false)
        toast({
          title: "Removed from favorites",
          description: `${movie.title} has been removed from your favorites`,
        })
      } else {
        // Add to favorites
        const { error } = await supabase.from("favorites").insert({
          user_id: userId,
          movie_id: movie.id,
        })

        if (error) throw error

        setIsFavorite(true)
        toast({
          title: "Added to favorites",
          description: `${movie.title} has been added to your favorites`,
        })
      }
    } catch (error) {
      console.error("Error updating favorites:", error)
      toast({
        title: "Error",
        description: "Failed to update favorites",
        variant: "destructive",
      })
    } finally {
      setIsUpdatingList(null)
    }
  }

  // Handle adding to watchlist
  const handleToggleWatchlist = async () => {
    if (!userId || currentIndex >= movies.length) return

    const movie = movies[currentIndex]
    setIsUpdatingList("watchlist")

    try {
      if (isInWatchlist) {
        // Remove from watchlist
        const { error } = await supabase.from("watchlist").delete().eq("user_id", userId).eq("movie_id", movie.id)

        if (error) throw error

        setIsInWatchlist(false)
        toast({
          title: "Removed from watchlist",
          description: `${movie.title} has been removed from your watchlist`,
        })
      } else {
        // Add to watchlist
        const { error } = await supabase.from("watchlist").insert({
          user_id: userId,
          movie_id: movie.id,
        })

        if (error) throw error

        setIsInWatchlist(true)
        toast({
          title: "Added to watchlist",
          description: `${movie.title} has been added to your watchlist`,
        })
      }
    } catch (error) {
      console.error("Error updating watchlist:", error)
      toast({
        title: "Error",
        description: "Failed to update watchlist",
        variant: "destructive",
      })
    } finally {
      setIsUpdatingList(null)
    }
  }

  // If authentication check is still in progress
  if (authStatus === "loading") {
    return (
      <div className="min-h-screen bg-black">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <div className="flex justify-center">
            <div className="animate-spin h-10 w-10 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        </div>
      </div>
    )
  }

  // If user is not authenticated
  if (authStatus === "unauthenticated") {
    return (
      <div className="min-h-screen bg-black">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <div className="max-w-md mx-auto bg-gray-800/50 p-8 rounded-lg text-center">
            <LogIn className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-4">Login Required</h2>
            <p className="text-gray-300 mb-6">
              You need to be logged in to rate movies and get personalized recommendations.
            </p>
            <Button onClick={handleLogin}>Log In</Button>
          </div>
        </div>
      </div>
    )
  }

  const currentMovie = movies[currentIndex]

  return (
    <div className="min-h-screen bg-black">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-8 text-center">Rate Movies</h1>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin h-10 w-10 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto bg-red-900/20 border border-red-900/50 p-8 rounded-lg text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-4">Error</h2>
            <p className="text-red-400 mb-6">{error}</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        ) : movies.length === 0 ? (
          <div className="max-w-md mx-auto bg-gray-800/50 p-8 rounded-lg text-center">
            <h2 className="text-2xl font-bold text-white mb-4">No Movies to Rate</h2>
            <p className="text-gray-300 mb-6">
              You've rated all available movies. Check out your personalized recommendations!
            </p>
            <Button onClick={() => router.push("/recommendations")}>View Recommendations</Button>
          </div>
        ) : currentIndex >= movies.length ? (
          <div className="max-w-md mx-auto bg-gray-800/50 p-8 rounded-lg text-center">
            <h2 className="text-2xl font-bold text-white mb-4">All Done!</h2>
            <p className="text-gray-300 mb-6">
              You've rated all the available movies in this batch. Would you like to rate more movies or check out your
              recommendations?
            </p>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => router.push("/recommendations")}>View Recommendations</Button>
              <Button variant="outline" onClick={handleLoadMoreMovies} disabled={isLoadingMore}>
                {isLoadingMore ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                    Loading...
                  </>
                ) : (
                  "Rate More Movies"
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-md mx-auto">
            {/* Movie Poster */}
            <div className="aspect-[2/3] relative rounded-lg overflow-hidden shadow-xl mb-6 mx-auto w-full max-w-[240px]">
              <div className="absolute inset-0 bg-gray-800/50"></div>
              <Image
                src={
                  currentMovie.posterPath && currentMovie.posterPath.startsWith("/")
                    ? `https://image.tmdb.org/t/p/w500${currentMovie.posterPath}`
                    : currentMovie.posterPath ||
                      `/placeholder.svg?height=360&width=240&query=${encodeURIComponent(currentMovie.title)}`
                }
                alt={currentMovie.title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 240px"
                priority
              />
            </div>

            {/* Movie Title */}
            <div className="text-center mb-4">
              <h2 className="text-2xl font-bold text-white">{currentMovie.title}</h2>
              <p className="text-gray-400 text-sm">
                {currentMovie.releaseDate ? new Date(currentMovie.releaseDate).getFullYear() : "Unknown year"}
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex justify-center gap-4 mb-6">
              <Button
                size="sm"
                variant={isFavorite ? "default" : "outline"}
                className={`flex items-center gap-2 ${isFavorite ? "bg-primary" : "border-gray-600"}`}
                onClick={handleToggleFavorite}
                disabled={isUpdatingList === "favorite"}
              >
                {isUpdatingList === "favorite" ? (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Heart className={`h-4 w-4 ${isFavorite ? "fill-white" : ""}`} />
                )}
                {isFavorite ? "Favorited" : "Favorite"}
              </Button>

              <Button
                size="sm"
                variant={isInWatchlist ? "default" : "outline"}
                className={`flex items-center gap-2 ${isInWatchlist ? "bg-secondary" : "border-gray-600"}`}
                onClick={handleToggleWatchlist}
                disabled={isUpdatingList === "watchlist"}
              >
                {isUpdatingList === "watchlist" ? (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {isInWatchlist ? "In Watchlist" : "Watchlist"}
              </Button>
            </div>

            {/* Rating Stars */}
            <div className="mb-8">
              <h3 className="text-xl font-semibold text-white mb-4 text-center">Rate this movie</h3>
              <div className="flex justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRate(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    disabled={isSubmitting}
                    className={`mx-2 transition-all ${isSubmitting ? "opacity-50" : "hover:scale-110"}`}
                  >
                    <Star
                      className={`h-10 w-10 ${
                        hoverRating >= star ? "text-yellow-400 fill-yellow-400" : "text-gray-400 hover:text-yellow-400"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between">
              <Button variant="outline" onClick={handleGoBack} disabled={isSubmitting} className="flex items-center">
                <ChevronLeft className="h-4 w-4 mr-1" />
                Go Back
              </Button>
              <Button variant="outline" onClick={handleSkip} disabled={isSubmitting}>
                Skip
              </Button>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8">
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${Math.min(100, (currentIndex / movies.length) * 100)}%` }}
                />
              </div>
              <p className="text-gray-300 text-center mt-2">
                Movie {currentIndex + 1} of {movies.length}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
