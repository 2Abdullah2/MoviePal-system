"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MovieGrid } from "@/components/movie-grid"
import { useToast } from "@/hooks/use-toast"
import {
  Smile,
  Frown,
  Save,
  AlertCircle,
  RefreshCw,
  History,
  Loader2,
  Zap,
  Dumbbell,
  PartyPopper,
  Award,
  Eye,
  Lightbulb,
  Target,
  CheckCircle,
  Activity,
  FrownIcon,
  XCircle,
  Skull,
  Ghost,
  Flame,
  ZapOffIcon as ZapNegative,
  CloudRain,
  Vibrate,
  Wind,
  AlertTriangle,
  ArrowDownUp,
} from "lucide-react"
import { saveMoodScores } from "@/app/actions/mood-actions"
import { useUser } from "@/contexts/user-context"
import { getSupabaseBrowserClient } from "@/lib/supabase-browser"

interface Movie {
  id: number
  title: string
  posterPath: string
  voteAverage: number
  releaseDate: string
  matchDetails?: {
    moviePositive: number
    movieNegative: number
    totalDiff: number
    originalScores?: {
      positive: number
      negative: number
    }
    oppositeScores?: {
      positive: number
      negative: number
    }
  }
}

interface MoodHistory {
  mood_id: number
  positive_score: number
  negative_score: number
  created_at: string
  positive_details?: Record<string, number>
  negative_details?: Record<string, number>
}

// PANAS emotions with icons
const positiveEmotions = [
  { name: "Interested", icon: Eye },
  { name: "Excited", icon: Zap },
  { name: "Strong", icon: Dumbbell },
  { name: "Enthusiastic", icon: PartyPopper },
  { name: "Proud", icon: Award },
  { name: "Alert", icon: AlertCircle },
  { name: "Inspired", icon: Lightbulb },
  { name: "Determined", icon: Target },
  { name: "Attentive", icon: CheckCircle },
  { name: "Active", icon: Activity },
]

const negativeEmotions = [
  { name: "Distressed", icon: FrownIcon },
  { name: "Upset", icon: XCircle },
  { name: "Guilty", icon: AlertTriangle },
  { name: "Scared", icon: Ghost },
  { name: "Hostile", icon: Flame },
  { name: "Irritable", icon: ZapNegative },
  { name: "Ashamed", icon: CloudRain },
  { name: "Nervous", icon: Vibrate },
  { name: "Jittery", icon: Wind },
  { name: "Afraid", icon: Skull },
]

// Rating labels
const ratingLabels = ["Very slightly or not at all", "A little", "Moderately", "Quite a bit", "Extremely"]

export default function MoodPage() {
  // Use state for ratings
  const [positiveRatings, setPositiveRatings] = useState<Record<string, number>>(
    Object.fromEntries(positiveEmotions.map((emotion) => [emotion.name, 1])),
  )
  const [negativeRatings, setNegativeRatings] = useState<Record<string, number>>(
    Object.fromEntries(negativeEmotions.map((emotion) => [emotion.name, 1])),
  )

  const [movies, setMovies] = useState<Movie[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUpdatingAffects, setIsUpdatingAffects] = useState(false)
  const [showUpdateButton, setShowUpdateButton] = useState(false)
  const [moodHistory, setMoodHistory] = useState<MoodHistory[]>([])
  const [showMoodHistory, setShowMoodHistory] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [fetchingLastMood, setFetchingLastMood] = useState(false)
  const [lastSavedMood, setLastSavedMood] = useState<MoodHistory | null>(null)
  const [loadingRecommendations, setLoadingRecommendations] = useState(false)
  const [hasLoadedLastMood, setHasLoadedLastMood] = useState(false)
  const [oppositeMovies, setOppositeMovies] = useState<Movie[]>([])
  const [isLoadingOpposite, setIsLoadingOpposite] = useState(false)
  const [supabaseError, setSupabaseError] = useState<string | null>(null)

  const { toast } = useToast()
  const router = useRouter()
  const { user, isLoading: userLoading } = useUser()

  // Initialize saved scores with current scores to avoid default values
  const [currentPositiveScore, setCurrentPositiveScore] = useState(10) // Default minimum
  const [currentNegativeScore, setCurrentNegativeScore] = useState(10) // Default minimum
  const [savedPositiveScore, setSavedPositiveScore] = useState(10) // Default minimum
  const [savedNegativeScore, setSavedNegativeScore] = useState(10) // Default minimum
  const [moodSaved, setMoodSaved] = useState(false)
  const [scoresChanged, setScoresChanged] = useState(false)

  // State persistence functionality
  const storeMoodState = () => {
    // Only store state if we have user and recommendations
    if (!user?.id || (!movies.length && !oppositeMovies.length)) return

    try {
      // Store the current state in sessionStorage
      const stateToStore = {
        positiveRatings,
        negativeRatings,
        currentPositiveScore,
        currentNegativeScore,
        savedPositiveScore,
        savedNegativeScore,
        moodSaved,
        scoresChanged,
        movies,
        oppositeMovies,
        lastUpdated: new Date().getTime(),
      }

      sessionStorage.setItem(`moodpal_mood_state_${user.id}`, JSON.stringify(stateToStore))
      console.log("Mood state saved to sessionStorage")
    } catch (error) {
      console.error("Error storing mood state:", error)
    }
  }

  // Function to restore mood state from storage
  const restoreMoodState = () => {
    if (!user?.id) return false

    try {
      const storedStateJson = sessionStorage.getItem(`moodpal_mood_state_${user.id}`)
      if (!storedStateJson) return false

      const storedState = JSON.parse(storedStateJson)

      // Check if the state is recent (less than 30 minutes old)
      const stateAge = new Date().getTime() - (storedState.lastUpdated || 0)
      const isStateRecent = stateAge < 30 * 60 * 1000 // 30 minutes in milliseconds

      if (!isStateRecent) {
        console.log("Stored mood state is too old, not restoring")
        return false
      }

      // Restore all the state
      setPositiveRatings(storedState.positiveRatings || positiveRatings)
      setNegativeRatings(storedState.negativeRatings || negativeRatings)
      setCurrentPositiveScore(storedState.currentPositiveScore || 10)
      setCurrentNegativeScore(storedState.currentNegativeScore || 10)
      setSavedPositiveScore(storedState.savedPositiveScore || 10)
      setSavedNegativeScore(storedState.savedNegativeScore || 10)
      setMoodSaved(storedState.moodSaved || false)
      setScoresChanged(storedState.scoresChanged || false)

      if (storedState.movies && storedState.movies.length) {
        setMovies(storedState.movies)
      }

      if (storedState.oppositeMovies && storedState.oppositeMovies.length) {
        setOppositeMovies(storedState.oppositeMovies)
      }

      toast({
        title: "Previous session restored",
        description: "Your previous mood selections and recommendations have been restored",
      })

      console.log("Mood state restored from sessionStorage")
      return true
    } catch (error) {
      console.error("Error restoring mood state:", error)
      return false
    }
  }

  // Check authentication and redirect if not authenticated
  useEffect(() => {
    if (!userLoading) {
      setCheckingAuth(false)
      if (!user) {
        // Redirect to login page with return URL
        const returnUrl = encodeURIComponent("/mood")
        router.push(`/login?redirect=${returnUrl}`)
      }
    }
  }, [user, userLoading, router])

  // Save mood state to sessionStorage whenever important state changes
  useEffect(() => {
    if (user?.id && (movies.length > 0 || oppositeMovies.length > 0)) {
      storeMoodState()
    }
  }, [
    user?.id,
    movies,
    oppositeMovies,
    positiveRatings,
    negativeRatings,
    savedPositiveScore,
    savedNegativeScore,
    moodSaved,
    scoresChanged,
  ])

  // Fetch the user's last saved mood when they load the page
  useEffect(() => {
    async function fetchLastSavedMood() {
      if (!user?.id || hasLoadedLastMood) return

      setFetchingLastMood(true)

      // Try to restore from session first
      const restoredFromSession = restoreMoodState()

      if (restoredFromSession) {
        setFetchingLastMood(false)
        setHasLoadedLastMood(true)
        return
      }

      // Continue with the existing code to fetch from Supabase
      try {
        const supabase = getSupabaseBrowserClient()

        // Handle potential errors with Supabase client
        if (!supabase) {
          setSupabaseError("Failed to initialize Supabase client")
          setFetchingLastMood(false)
          return
        }

        const { data, error } = await supabase
          .from("user_moods")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single()

        if (error) {
          if (error.code === "PGRST116") {
            // No mood found, not an error
            console.log("No previous mood found for user")
            setFetchingLastMood(false)
            setHasLoadedLastMood(true)
            return
          }
          throw error
        }

        if (data) {
          setLastSavedMood(data)

          // Set the saved scores
          setSavedPositiveScore(data.positive_score)
          setSavedNegativeScore(data.negative_score)
          setMoodSaved(true)

          // If we have detailed ratings, set those too
          if (data.positive_details) {
            const newPositiveRatings = { ...positiveRatings }
            for (const [emotion, rating] of Object.entries(data.positive_details)) {
              if (positiveEmotions.some((e) => e.name === emotion)) {
                newPositiveRatings[emotion] = rating as number
              }
            }
            setPositiveRatings(newPositiveRatings)
          }

          if (data.negative_details) {
            const newNegativeRatings = { ...negativeRatings }
            for (const [emotion, rating] of Object.entries(data.negative_details)) {
              if (negativeEmotions.some((e) => e.name === emotion)) {
                newNegativeRatings[emotion] = rating as number
              }
            }
            setNegativeRatings(newNegativeRatings)
          }

          // Show a toast notification
          toast({
            title: "Previous mood loaded",
            description: `Loaded your last saved mood from ${new Date(data.created_at).toLocaleString()}`,
          })

          // Get recommendations based on this mood
          await getRecommendationsFromLastMood(data)
        }
      } catch (error) {
        console.error("Error fetching last saved mood:", error)
        setSupabaseError("Failed to fetch your mood history")
      } finally {
        setFetchingLastMood(false)
        setHasLoadedLastMood(true)
      }
    }

    if (user?.id && !userLoading && !hasLoadedLastMood) {
      fetchLastSavedMood()
    }
  }, [user, userLoading, hasLoadedLastMood])

  // Calculate total scores whenever ratings change
  useEffect(() => {
    const posScore = Object.values(positiveRatings).reduce((sum, rating) => sum + rating, 0)
    const negScore = Object.values(negativeRatings).reduce((sum, rating) => sum + rating, 0)

    setCurrentPositiveScore(posScore)
    setCurrentNegativeScore(negScore)

    // Check if scores have changed from saved values
    if (moodSaved && (posScore !== savedPositiveScore || negScore !== savedNegativeScore)) {
      setScoresChanged(true)
    } else {
      setScoresChanged(false)
    }
  }, [positiveRatings, negativeRatings, moodSaved, savedPositiveScore, savedNegativeScore])

  const handlePositiveRatingChange = (emotion: string, value: number) => {
    setPositiveRatings((prev) => ({
      ...prev,
      [emotion]: value,
    }))
  }

  const handleNegativeRatingChange = (emotion: string, value: number) => {
    setNegativeRatings((prev) => ({
      ...prev,
      [emotion]: value,
    }))
  }

  const handleSaveMood = async () => {
    if (!user?.id) {
      toast({
        title: "Not logged in",
        description: "Please log in to save your mood",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)

    try {
      // Save mood to database using the server action
      const result = await saveMoodScores(
        user.id,
        currentPositiveScore,
        currentNegativeScore,
        positiveRatings,
        negativeRatings,
      )

      if (!result.success) {
        throw new Error("Failed to save mood")
      }

      // Save the current scores
      setSavedPositiveScore(currentPositiveScore)
      setSavedNegativeScore(currentNegativeScore)
      setMoodSaved(true)
      setScoresChanged(false)

      toast({
        title: "Mood Saved",
        description: `Your mood profile has been saved: Positive ${currentPositiveScore}/50, Negative ${currentNegativeScore}/50`,
      })

      console.log("Saved mood values:", {
        positive: currentPositiveScore,
        negative: currentNegativeScore,
      })

      // Refresh mood history
      await fetchMoodHistory()
    } catch (error) {
      console.error("Error saving mood:", error)
      toast({
        title: "Error",
        description: "Failed to save your mood",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const fetchMoodHistory = async () => {
    if (!user?.id) return

    try {
      const supabase = getSupabaseBrowserClient()

      // Handle potential errors with Supabase client
      if (!supabase) {
        setSupabaseError("Failed to initialize Supabase client")
        return
      }

      const { data, error } = await supabase
        .from("user_moods")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10)

      if (error) throw error

      setMoodHistory(data || [])

      // Update last saved mood if we have history
      if (data && data.length > 0) {
        setLastSavedMood(data[0])
      }
    } catch (error) {
      console.error("Error fetching mood history:", error)
      toast({
        title: "Error",
        description: "Failed to fetch your mood history",
        variant: "destructive",
      })
    }
  }

  // Fetch mood history when user is available
  useEffect(() => {
    if (user?.id) {
      fetchMoodHistory()
    }
  }, [user])

  const getOppositeRecommendations = async (positiveScore: number, negativeScore: number) => {
    if (!user?.id) return

    setIsLoadingOpposite(true)

    try {
      // Use the dedicated opposite mood API endpoint
      console.log("Getting opposite mood recommendations using scores:", {
        positiveScore,
        negativeScore,
      })

      const response = await fetch("/api/recommendations/opposite-mood", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          positiveScore,
          negativeScore,
          userId: user.id,
          timestamp: new Date().getTime(), // Add timestamp to prevent caching
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`API error: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      console.log("Received opposite recommendations:", data)

      if (!data.movies || data.movies.length === 0) {
        console.log("No opposite mood recommendations found")
        return
      }

      setOppositeMovies(data.movies)
    } catch (error) {
      console.error("Error fetching opposite recommendations:", error)
    } finally {
      setIsLoadingOpposite(false)
    }
  }

  const getRecommendationsFromLastMood = async (moodData: MoodHistory) => {
    if (!user?.id) return

    setLoadingRecommendations(true)

    try {
      // Use the mood data for recommendations
      const scoresToUse = {
        positiveScore: moodData.positive_score,
        negativeScore: moodData.negative_score,
        userId: user.id,
      }

      console.log("Getting recommendations from last saved mood:", scoresToUse)

      // Use the direct API endpoint with explicit scores
      const response = await fetch("/api/recommendations/mood-direct", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...scoresToUse,
          positiveDetails: moodData.positive_details || {},
          negativeDetails: moodData.negative_details || {},
          timestamp: new Date().getTime(), // Add timestamp to prevent caching
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`API error: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      console.log("Received recommendations:", data)

      if (!data.movies || data.movies.length === 0) {
        toast({
          title: "No movies found",
          description: "No recommendations found for your last saved mood",
          variant: "destructive",
        })
        return
      }

      // Check if we need to show the update button
      if (data.note && data.note.includes("randomly generated")) {
        setShowUpdateButton(true)
      }

      setMovies(data.movies)

      // Also fetch opposite mood recommendations
      await getOppositeRecommendations(moodData.positive_score, moodData.negative_score)
    } catch (error) {
      console.error("Error fetching recommendations from last mood:", error)
      toast({
        title: "Error",
        description: "Failed to fetch recommendations for your last saved mood",
        variant: "destructive",
      })

      // Show update button if there's an error
      setShowUpdateButton(true)
    } finally {
      setLoadingRecommendations(false)
      // After successfully getting recommendations and setting state
      setTimeout(() => {
        storeMoodState() // Store the state after a small delay to ensure all state updates have processed
      }, 100)
    }
  }

  const handleGetRecommendations = async () => {
    if (!user?.id) {
      toast({
        title: "Not logged in",
        description: "Please log in to get recommendations",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      // If mood hasn't been saved yet or has changed, save it first
      if (!moodSaved || scoresChanged) {
        setSavedPositiveScore(currentPositiveScore)
        setSavedNegativeScore(currentNegativeScore)
        setMoodSaved(true)
        setScoresChanged(false)

        // Save to database
        try {
          await saveMoodScores(user.id, currentPositiveScore, currentNegativeScore, positiveRatings, negativeRatings)
        } catch (error) {
          console.error("Error auto-saving mood:", error)
        }
      }

      // Always use the saved scores for recommendations
      const scoresToUse = {
        positiveScore: savedPositiveScore,
        negativeScore: savedNegativeScore,
        userId: user.id,
      }

      console.log("Sending mood scores to API:", scoresToUse)

      // Use the direct API endpoint with explicit scores
      const response = await fetch("/api/recommendations/mood-direct", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...scoresToUse,
          positiveDetails: positiveRatings,
          negativeDetails: negativeRatings,
          timestamp: new Date().getTime(), // Add timestamp to prevent caching
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`API error: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      console.log("Received recommendations:", data)

      if (!data.movies || data.movies.length === 0) {
        toast({
          title: "No movies found",
          description: "Try adjusting your mood ratings",
          variant: "destructive",
        })
        return
      }

      // Check if we need to show the update button
      if (data.note && data.note.includes("randomly generated")) {
        setShowUpdateButton(true)
      }

      setMovies(data.movies)

      // Also get opposite mood recommendations
      await getOppositeRecommendations(savedPositiveScore, savedNegativeScore)
    } catch (error) {
      console.error("Error fetching recommendations:", error)
      toast({
        title: "Error",
        description: "Failed to fetch recommendations. Please try again.",
        variant: "destructive",
      })

      // Show update button if there's an error
      setShowUpdateButton(true)
    } finally {
      setIsLoading(false)
      // After successfully getting recommendations and setting state
      setTimeout(() => {
        storeMoodState() // Store the state after a small delay to ensure all state updates have processed
      }, 100)
    }
  }

  const handleUpdateMovieAffects = async () => {
    if (!user?.id) return

    setIsUpdatingAffects(true)
    try {
      const response = await fetch("/api/admin/update-movie-affects", {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to update movie affects")
      }

      const data = await response.json()

      toast({
        title: "Success",
        description: data.message || "Movie affect values have been updated",
      })

      // Hide the update button
      setShowUpdateButton(false)

      // Get recommendations again
      await handleGetRecommendations()
    } catch (error) {
      console.error("Error updating movie affects:", error)
      toast({
        title: "Error",
        description: "Failed to update movie affect values",
        variant: "destructive",
      })
    } finally {
      setIsUpdatingAffects(false)
    }
  }

  // Show loading state while checking authentication
  if (checkingAuth || userLoading) {
    return (
      <>
        <Navbar />
        <div className="container mx-auto px-4 py-8 flex flex-col items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
          <p className="text-lg text-gray-400">Loading your mood profile...</p>
        </div>
      </>
    )
  }

  // If not authenticated, don't render the page content (redirect happens in useEffect)
  if (!user) {
    return null
  }

  // Show error state if there's a Supabase error
  if (supabaseError) {
    return (
      <>
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <Card className="mb-6 bg-red-900/20 border-red-900/50">
            <CardContent className="p-4 flex items-center">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <div>
                <h3 className="font-medium text-red-500">Database Connection Error</h3>
                <p className="text-gray-300">{supabaseError}</p>
                <Button onClick={() => window.location.reload()} className="mt-2 bg-red-600 hover:bg-red-700">
                  Retry Connection
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-8 bg-black/60 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">How are you feeling right now?</CardTitle>
              <CardDescription>
                Rate each emotion on a scale from 1 (very slightly or not at all) to 5 (extremely)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-400 mb-4">
                Please try again later when the database connection is restored. Your mood data will be saved locally
                until then.
              </p>
            </CardContent>
          </Card>
        </div>
      </>
    )
  }

  return (
    <>
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Find Movies Based on Your Mood</h1>

        {fetchingLastMood && (
          <Card className="mb-6 bg-blue-900/20 border-blue-900/50">
            <CardContent className="p-4 flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500 mr-2" />
              <p className="text-blue-500">Loading your last saved mood...</p>
            </CardContent>
          </Card>
        )}

        {showUpdateButton && (
          <Card className="mb-6 bg-yellow-900/20 border-yellow-900/50">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 text-yellow-500 mr-2" />
                <p className="text-yellow-500">
                  Movies in the database don't have mood values. Update them for better recommendations.
                </p>
              </div>
              <Button
                onClick={handleUpdateMovieAffects}
                disabled={isUpdatingAffects}
                className="bg-yellow-600 hover:bg-yellow-700 text-white"
              >
                {isUpdatingAffects ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                    Updating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Update Movie Affects
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        <Card className="mb-8 bg-black/60 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white">How are you feeling right now?</CardTitle>
            <CardDescription>
              Rate each emotion on a scale from 1 (very slightly or not at all) to 5 (extremely)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="positive" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6 bg-gray-900 border-gray-800">
                <TabsTrigger value="positive" className="data-[state=active]:bg-green-700">
                  <Smile className="mr-2 h-4 w-4" />
                  Positive Emotions
                </TabsTrigger>
                <TabsTrigger value="negative" className="data-[state=active]:bg-red-700">
                  <Frown className="mr-2 h-4 w-4" />
                  Negative Emotions
                </TabsTrigger>
              </TabsList>

              <TabsContent value="positive" className="space-y-4">
                <div className="bg-gray-800/40 p-4 rounded-lg mb-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium">Total Positive Score:</h3>
                    <span className="font-bold text-green-500">{currentPositiveScore}/50</span>
                  </div>
                </div>

                {/* Legend for ratings */}
                <div className="flex justify-between px-2 mb-2 text-xs text-gray-400">
                  <span>Not at all</span>
                  <span>A little</span>
                  <span>Moderately</span>
                  <span>Quite a bit</span>
                  <span>Extremely</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {positiveEmotions.map((emotion) => (
                    <Card key={emotion.name} className="bg-gray-800/30 border-gray-700 overflow-hidden">
                      <div className="p-3 flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="bg-green-900/30 p-2 rounded-full mr-3">
                            <emotion.icon className="h-5 w-5 text-green-500" />
                          </div>
                          <span className="font-medium text-white">{emotion.name}</span>
                        </div>
                        <span className="text-xs text-green-400 font-medium">
                          {ratingLabels[positiveRatings[emotion.name] - 1]}
                        </span>
                      </div>
                      <div className="flex h-10 bg-gray-900">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <button
                            key={value}
                            onClick={() => handlePositiveRatingChange(emotion.name, value)}
                            className={`flex-1 h-full transition-all duration-200 ${
                              positiveRatings[emotion.name] === value
                                ? "bg-green-600"
                                : value <= positiveRatings[emotion.name]
                                  ? "bg-green-800/40"
                                  : "bg-gray-800 hover:bg-gray-700"
                            }`}
                            aria-label={`Rate ${emotion.name} as ${value}`}
                          >
                            {positiveRatings[emotion.name] === value && (
                              <div className="flex items-center justify-center h-full w-full">
                                <span className="text-white font-bold">{value}</span>
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="negative" className="space-y-4">
                <div className="bg-gray-800/40 p-4 rounded-lg mb-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium">Total Negative Score:</h3>
                    <span className="font-bold text-red-500">{currentNegativeScore}/50</span>
                  </div>
                </div>

                {/* Legend for ratings */}
                <div className="flex justify-between px-2 mb-2 text-xs text-gray-400">
                  <span>Not at all</span>
                  <span>A little</span>
                  <span>Moderately</span>
                  <span>Quite a bit</span>
                  <span>Extremely</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {negativeEmotions.map((emotion) => (
                    <Card key={emotion.name} className="bg-gray-800/30 border-gray-700 overflow-hidden">
                      <div className="p-3 flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="bg-red-900/30 p-2 rounded-full mr-3">
                            <emotion.icon className="h-5 w-5 text-red-500" />
                          </div>
                          <span className="font-medium text-white">{emotion.name}</span>
                        </div>
                        <span className="text-xs text-red-400 font-medium">
                          {ratingLabels[negativeRatings[emotion.name] - 1]}
                        </span>
                      </div>
                      <div className="flex h-10 bg-gray-900">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <button
                            key={value}
                            onClick={() => handleNegativeRatingChange(emotion.name, value)}
                            className={`flex-1 h-full transition-all duration-200 ${
                              negativeRatings[emotion.name] === value
                                ? "bg-red-600"
                                : value <= negativeRatings[emotion.name]
                                  ? "bg-red-800/40"
                                  : "bg-gray-800 hover:bg-gray-700"
                            }`}
                            aria-label={`Rate ${emotion.name} as ${value}`}
                          >
                            {negativeRatings[emotion.name] === value && (
                              <div className="flex items-center justify-center h-full w-full">
                                <span className="text-white font-bold">{value}</span>
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            <div className="mt-8 flex flex-col gap-4">
              {/* Two-step process: First save mood, then get recommendations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button
                  onClick={handleSaveMood}
                  disabled={isLoading || isSaving}
                  className="bg-secondary hover:bg-secondary/90"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Current Mood
                    </>
                  )}
                </Button>

                <Button
                  onClick={handleGetRecommendations}
                  disabled={isLoading}
                  className="bg-amber-500 hover:bg-amber-600 text-black font-medium"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-black border-t-transparent rounded-full mr-2"></div>
                      Finding Movies...
                    </>
                  ) : (
                    "Show Me Mood Matches"
                  )}
                </Button>
              </div>

              <Button onClick={() => setShowMoodHistory(!showMoodHistory)} variant="outline" className="mt-2">
                <History className="mr-2 h-4 w-4" />
                {showMoodHistory ? "Hide Mood History" : "Show Mood History"}
              </Button>

              {showMoodHistory && moodHistory.length > 0 && (
                <div className="mt-2 p-3 bg-gray-800/40 rounded-lg">
                  <h3 className="font-medium mb-2">Your Mood History:</h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {moodHistory.map((mood) => (
                      <div key={mood.mood_id} className="flex justify-between items-center p-2 bg-gray-700/30 rounded">
                        <div>
                          <span className="text-green-500 mr-2">P: {mood.positive_score}/50</span>
                          <span className="text-red-500">N: {mood.negative_score}/50</span>
                        </div>
                        <span className="text-xs text-gray-400">{new Date(mood.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {moodSaved && (
                <div className="mt-2 p-3 bg-gray-800/40 rounded-lg">
                  <h3 className="font-medium mb-1">Saved Mood Profile:</h3>
                  <div className="flex justify-between items-center">
                    <span>Positive Affect:</span>
                    <span className="font-bold text-green-500">{savedPositiveScore}/50</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Negative Affect:</span>
                    <span className="font-bold text-red-500">{savedNegativeScore}/50</span>
                  </div>
                  {scoresChanged && (
                    <p className="text-yellow-500 text-sm mt-2">
                      ⚠️ Your current mood differs from your saved mood. Save again to update.
                    </p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {(movies.length > 0 || oppositeMovies.length > 0) && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4 text-white">Movie Recommendations</h2>

            <Tabs defaultValue="matching" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6 bg-gray-900 border-gray-800">
                <TabsTrigger value="matching" className="data-[state=active]:bg-green-700">
                  <Smile className="mr-2 h-4 w-4" />
                  Matching Your Mood
                </TabsTrigger>
                <TabsTrigger value="opposite" className="data-[state=active]:bg-purple-700">
                  <ArrowDownUp className="mr-2 h-4 w-4" />
                  Opposite Mood
                </TabsTrigger>
              </TabsList>

              <TabsContent value="matching" className="space-y-4">
                <Card className="bg-gradient-to-r from-green-900/30 to-blue-900/30 border-green-800/50">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-white flex items-center">
                      <Smile className="h-5 w-5 mr-2 text-green-400" />
                      Movies Matching Your Current Mood
                    </CardTitle>
                    <CardDescription>
                      These movies closely match both your positive score ({savedPositiveScore}/50) and negative score (
                      {savedNegativeScore}/50), finding content that aligns with your current emotional state.
                    </CardDescription>
                  </CardHeader>
                </Card>

                {isLoading ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-green-500 mr-2" />
                    <p className="text-lg text-gray-400">Finding matching mood movies...</p>
                  </div>
                ) : movies.length > 0 ? (
                  <MovieGrid movies={movies} />
                ) : (
                  <div className="text-center py-12 text-gray-400">
                    No matching movies found. Try adjusting your mood ratings.
                  </div>
                )}
              </TabsContent>

              <TabsContent value="opposite" className="space-y-4">
                <Card className="bg-gradient-to-r from-purple-900/30 to-pink-900/30 border-purple-800/50">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-white flex items-center">
                      <ArrowDownUp className="h-5 w-5 mr-2 text-purple-400" />
                      Movies for Your Opposite Mood
                    </CardTitle>
                    <CardDescription>
                      These movies match the complete opposite of your current mood - with inverted positive (
                      {60 - savedPositiveScore}/50) and negative ({60 - savedNegativeScore}/50) scores, potentially
                      offering a contrasting emotional experience.
                    </CardDescription>
                  </CardHeader>
                </Card>

                {isLoadingOpposite ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-500 mr-2" />
                    <p className="text-lg text-gray-400">Finding opposite mood movies...</p>
                  </div>
                ) : oppositeMovies.length > 0 ? (
                  <MovieGrid movies={oppositeMovies} />
                ) : (
                  <div className="text-center py-12 text-gray-400">
                    No opposite mood movies found. Try adjusting your mood ratings.
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </>
  )
}
