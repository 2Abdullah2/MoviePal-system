"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { Star, Calendar, User, Users, Heart, Plus, Check, ThumbsUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoodMeter } from "@/components/mood-meter"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { useToast } from "@/hooks/use-toast"
import { formatPosterUrl, formatBackdropUrl } from "@/lib/image-utils"
import { useUser } from "@/contexts/user-context"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"

interface MovieDetailsProps {
  movie: {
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
    matchDetails?: {
      moviePositive: number
      movieNegative: number
      totalDiff: number
    }
  }
}

export function MovieDetails({ movie }: MovieDetailsProps) {
  const [userRating, setUserRating] = useState<number | null>(null)
  const [isFavorite, setIsFavorite] = useState(false)
  const [isInWatchlist, setIsInWatchlist] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { user } = useUser()
  const { toast } = useToast()
  const supabase = createClientComponentClient()
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [imageError, setImageError] = useState(false)

  // Mood feedback state
  const [showMoodFeedback, setShowMoodFeedback] = useState(false)
  const [positiveFeedback, setPositiveFeedback] = useState<number>(movie.positiveAffect || 25)
  const [negativeFeedback, setNegativeFeedback] = useState<number>(movie.negativeAffect || 25)
  const [existingFeedback, setExistingFeedback] = useState<{
    positive_affect: number
    negative_affect: number
    status: string
  } | null>(null)
  const [isFeedbackSubmitting, setIsFeedbackSubmitting] = useState(false)

  // Format release date
  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" }
    return new Date(dateString).toLocaleDateString(undefined, options)
  }

  useEffect(() => {
    const checkUserInteractions = async () => {
      if (!user) return

      try {
        // Check if movie is in favorites
        const { data: favoriteData } = await supabase
          .from("favorites")
          .select("favorite_id")
          .eq("user_id", user.id)
          .eq("movie_id", movie.id)
          .single()

        setIsFavorite(!!favoriteData)

        // Check if movie is in watchlist
        const { data: watchlistData } = await supabase
          .from("watchlist")
          .select("watchlist_id")
          .eq("user_id", user.id)
          .eq("movie_id", movie.id)
          .single()

        setIsInWatchlist(!!watchlistData)

        // Check if movie has been rated
        const { data: ratingData } = await supabase
          .from("ratings")
          .select("rating")
          .eq("user_id", user.id)
          .eq("movie_id", movie.id)
          .single()

        if (ratingData) {
          setUserRating(ratingData.rating)
        }

        // Check if user has already submitted mood feedback
        const { data: feedbackData } = await supabase
          .from("mood_feedback")
          .select("positive_affect, negative_affect, status")
          .eq("user_id", user.id)
          .eq("movie_id", movie.id)
          .single()

        if (feedbackData) {
          setExistingFeedback(feedbackData)
          setPositiveFeedback(feedbackData.positive_affect)
          setNegativeFeedback(feedbackData.negative_affect)
        }
      } catch (error) {
        console.error("Error checking user interactions:", error)
      }
    }

    checkUserInteractions()
  }, [user, movie.id, supabase])

  const handleToggleFavorite = async () => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to add movies to your favorites",
      })
      return
    }

    setIsSubmitting(true)
    try {
      if (isFavorite) {
        // Remove from favorites
        const { error } = await supabase.from("favorites").delete().eq("user_id", user.id).eq("movie_id", movie.id)

        if (error) throw error

        setIsFavorite(false)
        toast({
          title: "Removed from favorites",
          description: `${movie.title} has been removed from your favorites`,
        })
      } else {
        // Add to favorites
        const { error } = await supabase.from("favorites").insert({
          user_id: user.id,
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
      setIsSubmitting(false)
    }
  }

  const handleToggleWatchlist = async () => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to add movies to your watchlist",
      })
      return
    }

    setIsSubmitting(true)
    try {
      if (isInWatchlist) {
        // Remove from watchlist
        const { error } = await supabase.from("watchlist").delete().eq("user_id", user.id).eq("movie_id", movie.id)

        if (error) throw error

        setIsInWatchlist(false)
        toast({
          title: "Removed from watchlist",
          description: `${movie.title} has been removed from your watchlist`,
        })
      } else {
        // Add to watchlist
        const { error } = await supabase.from("watchlist").insert({
          user_id: user.id,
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
      setIsSubmitting(false)
    }
  }

  const handleRate = async (rating: number) => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to rate movies",
      })
      return
    }

    setIsSubmitting(true)
    try {
      // Check if rating already exists
      const { data: existingRating } = await supabase
        .from("ratings")
        .select("rating_id")
        .eq("user_id", user.id)
        .eq("movie_id", movie.id)
        .single()

      if (existingRating) {
        // Update existing rating
        const { error } = await supabase
          .from("ratings")
          .update({ rating, date_rated: new Date().toISOString() })
          .eq("rating_id", existingRating.rating_id)

        if (error) throw error
      } else {
        // Add new rating
        const { error } = await supabase.from("ratings").insert({
          user_id: user.id,
          movie_id: movie.id,
          rating,
        })

        if (error) throw error
      }

      setUserRating(rating)
      toast({
        title: "Rating Submitted",
        description: `You rated ${movie.title} ${rating} out of 5 stars`,
      })
    } catch (error) {
      console.error("Error submitting rating:", error)
      toast({
        title: "Error",
        description: "Failed to submit rating",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitMoodFeedback = async () => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to submit mood feedback",
      })
      return
    }

    setIsFeedbackSubmitting(true)
    try {
      // Check if feedback already exists
      if (existingFeedback) {
        // Update existing feedback
        const { error } = await supabase
          .from("mood_feedback")
          .update({
            positive_affect: positiveFeedback,
            negative_affect: negativeFeedback,
            feedback_date: new Date().toISOString(),
            status: "pending", // Reset to pending when updated
          })
          .eq("user_id", user.id)
          .eq("movie_id", movie.id)

        if (error) throw error
      } else {
        // Add new feedback
        const { error } = await supabase.from("mood_feedback").insert({
          user_id: user.id,
          movie_id: movie.id,
          positive_affect: positiveFeedback,
          negative_affect: negativeFeedback,
        })

        if (error) throw error
      }

      // Update local state
      setExistingFeedback({
        positive_affect: positiveFeedback,
        negative_affect: negativeFeedback,
        status: "pending",
      })

      toast({
        title: "Feedback Submitted",
        description: "Thank you for your feedback on this movie's mood values!",
      })

      // Hide the form after submission
      setShowMoodFeedback(false)
    } catch (error) {
      console.error("Error submitting mood feedback:", error)
      toast({
        title: "Error",
        description: "Failed to submit mood feedback",
        variant: "destructive",
      })
    } finally {
      setIsFeedbackSubmitting(false)
    }
  }

  return (
    <div>
      {/* Backdrop */}
      <div className="relative h-[50vh] w-full">
        <Image
          src={formatBackdropUrl(movie.backdropPath || movie.posterPath, movie.title)}
          alt={movie.title}
          fill
          className="object-cover object-center"
          priority
          onError={() => setImageError(true)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent" />
      </div>

      {/* Movie Info */}
      <div className="container mx-auto px-4 -mt-32 relative z-10">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Poster */}
          <div className="flex-shrink-0 w-full md:w-64 lg:w-80">
            <div className="aspect-[2/3] relative rounded-lg overflow-hidden shadow-xl">
              <Image
                src={formatPosterUrl(movie.posterPath, movie.title) || "/placeholder.svg"}
                alt={movie.title}
                fill
                className="object-cover"
                onError={() => setImageError(true)}
              />
            </div>

            {/* Rating Stars */}
            <div className="mt-4 bg-black/30 p-4 rounded-lg">
              <h3 className="text-white font-medium mb-2">Rate this movie:</h3>
              <div className="flex justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRate(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    disabled={isSubmitting}
                    className={`mx-1 transition-all ${isSubmitting ? "opacity-50" : "hover:scale-110"}`}
                  >
                    <Star
                      className={`h-8 w-8 ${
                        (hoverRating && star <= hoverRating) || (userRating && star <= userRating && !hoverRating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-400"
                      }`}
                    />
                  </button>
                ))}
              </div>

              {/* Favorite Button (shows after rating) */}
              {
                <div className="flex flex-col gap-2 mt-4">
                  <Button
                    onClick={handleToggleFavorite}
                    disabled={isSubmitting}
                    variant={isFavorite ? "default" : "outline"}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    <Heart className={isFavorite ? "fill-white" : ""} size={16} />
                    {isFavorite ? "Remove from Favorites" : "Add to Favorites"}
                  </Button>
                  <Button
                    onClick={handleToggleWatchlist}
                    disabled={isSubmitting}
                    variant={isInWatchlist ? "default" : "outline"}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    {isInWatchlist ? (
                      <>
                        <Check className="fill-white" size={16} />
                        Remove from Watchlist
                      </>
                    ) : (
                      <>
                        <Plus size={16} />
                        Add to Watchlist
                      </>
                    )}
                  </Button>
                </div>
              }
            </div>
          </div>

          {/* Details */}
          <div className="flex-1">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">{movie.title}</h1>

            {/* Metadata */}
            <div className="flex flex-wrap gap-4 mb-6">
              <div className="flex items-center text-yellow-400">
                <Star className="h-5 w-5 mr-1 fill-yellow-400 stroke-yellow-400" />
                <span className="font-medium">{movie.voteAverage.toFixed(1)}</span>
                <span className="text-gray-400 ml-1">({movie.voteCount} votes)</span>
              </div>

              {movie.releaseDate && (
                <div className="flex items-center text-gray-300">
                  <Calendar className="h-5 w-5 mr-1" />
                  <span>{formatDate(movie.releaseDate)}</span>
                </div>
              )}

              {movie.director && (
                <div className="flex items-center text-gray-300">
                  <User className="h-5 w-5 mr-1" />
                  <span>{movie.director}</span>
                </div>
              )}
            </div>

            {/* Genres */}
            <div className="flex flex-wrap gap-2 mb-6">
              {movie.genres.map((genre) => (
                <Badge key={genre} variant="outline" className="border-gray-600 text-gray-300">
                  {genre}
                </Badge>
              ))}
            </div>

            {/* Overview */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-2">Overview</h2>
              <p className="text-gray-300">{movie.overview}</p>
            </div>

            {/* Mood Meter */}
            {(movie.positiveAffect !== undefined || movie.negativeAffect !== undefined) && (
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-white mb-4">Mood Meter</h2>
                <MoodMeter positiveAffect={movie.positiveAffect || 0} negativeAffect={movie.negativeAffect || 0} />
                {movie.matchDetails && (
                  <div className="mt-4">
                    <p className="text-gray-300">
                      Match Details: Positive={movie.matchDetails.moviePositive}, Negative=
                      {movie.matchDetails.movieNegative}, Total Difference={movie.matchDetails.totalDiff}
                    </p>
                  </div>
                )}

                {/* Mood Feedback Section */}
                <div className="mt-6">
                  {!showMoodFeedback ? (
                    <div className="flex items-center">
                      <Button
                        onClick={() => setShowMoodFeedback(true)}
                        variant="outline"
                        className="flex items-center gap-2"
                      >
                        <ThumbsUp size={16} />
                        {existingFeedback ? "Edit Your Mood Feedback" : "Don't Agree? Give Your Opinion"}
                      </Button>

                      {existingFeedback && (
                        <span className="ml-3 text-sm text-gray-400">
                          Status:{" "}
                          <span
                            className={`font-medium ${
                              existingFeedback.status === "approved"
                                ? "text-green-400"
                                : existingFeedback.status === "rejected"
                                  ? "text-red-400"
                                  : "text-yellow-400"
                            }`}
                          >
                            {existingFeedback.status.charAt(0).toUpperCase() + existingFeedback.status.slice(1)}
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <Card className="bg-gray-900 border-gray-700">
                      <CardHeader>
                        <CardTitle className="text-white text-lg">Your Mood Feedback</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label htmlFor="positive-affect" className="text-gray-300">
                              Positive Affect: {positiveFeedback.toFixed(1)}
                            </Label>
                            <span className="text-sm text-gray-400">
                              Current: {movie.positiveAffect?.toFixed(1) || "N/A"}
                            </span>
                          </div>
                          <Slider
                            id="positive-affect"
                            min={0}
                            max={50}
                            step={0.1}
                            value={[positiveFeedback]}
                            onValueChange={(values) => setPositiveFeedback(values[0])}
                            className="cursor-pointer"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label htmlFor="negative-affect" className="text-gray-300">
                              Negative Affect: {negativeFeedback.toFixed(1)}
                            </Label>
                            <span className="text-sm text-gray-400">
                              Current: {movie.negativeAffect?.toFixed(1) || "N/A"}
                            </span>
                          </div>
                          <Slider
                            id="negative-affect"
                            min={0}
                            max={50}
                            step={0.1}
                            value={[negativeFeedback]}
                            onValueChange={(values) => setNegativeFeedback(values[0])}
                            className="cursor-pointer"
                          />
                        </div>
                      </CardContent>
                      <CardFooter className="flex justify-between">
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setShowMoodFeedback(false)
                            // Reset to original values if canceling
                            if (existingFeedback) {
                              setPositiveFeedback(existingFeedback.positive_affect)
                              setNegativeFeedback(existingFeedback.negative_affect)
                            } else {
                              setPositiveFeedback(movie.positiveAffect || 25)
                              setNegativeFeedback(movie.negativeAffect || 25)
                            }
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleSubmitMoodFeedback}
                          disabled={isFeedbackSubmitting}
                          className="bg-amber-600 hover:bg-amber-700"
                        >
                          {isFeedbackSubmitting ? "Submitting..." : "Submit Feedback"}
                        </Button>
                      </CardFooter>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {/* Cast */}
            {movie.actors.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-white mb-2 flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  Cast
                </h2>
                <div className="flex flex-wrap gap-2">
                  {movie.actors.map((actor) => (
                    <Badge key={actor} className="bg-gray-800 hover:bg-gray-700 text-gray-200">
                      {actor}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
