"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { useUser } from "@/contexts/user-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Heart, ListChecks, Star, User, Mail, Calendar, Award, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@supabase/supabase-js"
import Link from "next/link"

// Add this function to determine user rank based on movie count
function getUserRank(movieCount: number): { title: string; emoji: string } {
  if (movieCount >= 200) return { title: "Cinema Royalty", emoji: "👑" }
  if (movieCount >= 150) return { title: "Silver Screen Legend", emoji: "🌟" }
  if (movieCount >= 100) return { title: "Director's Cut", emoji: "🎬" }
  if (movieCount >= 75) return { title: "Binge Master", emoji: "🍿" }
  if (movieCount >= 50) return { title: "Movie Buff", emoji: "🎭" }
  if (movieCount >= 35) return { title: "Critic", emoji: "📝" }
  if (movieCount >= 20) return { title: "Cinephile", emoji: "🎞️" }
  if (movieCount >= 10) return { title: "Fan", emoji: "🎥" }
  if (movieCount >= 5) return { title: "Explorer", emoji: "🔍" }
  return { title: "Visitor", emoji: "👋" }
}

export default function ProfilePage() {
  const { user, isLoading: isUserLoading, logout } = useUser()
  const [userProfile, setUserProfile] = useState<any>(null)
  const [userStats, setUserStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [fullName, setFullName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  // Debug logging
  useEffect(() => {
    console.log("User context state:", { user, isUserLoading })
  }, [user, isUserLoading])

  useEffect(() => {
    // Redirect if not logged in and not loading
    if (!isUserLoading && !user) {
      console.log("No user found, redirecting to login")
      router.push("/login?redirect=profile")
      return
    }

    // Only fetch data when user is available
    if (user && !isUserLoading) {
      console.log("User available, fetching profile data")
      fetchUserData()
    }
  }, [user, isUserLoading])

  const fetchUserData = async () => {
    if (!user) {
      console.log("No user available for fetchUserData")
      return
    }

    console.log("Starting to fetch user data for:", user.id)
    setIsLoading(true)
    setError(null)

    try {
      // Initialize Supabase client
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Supabase environment variables are missing")
      }

      console.log("Initializing Supabase client")
      const supabase = createClient(supabaseUrl, supabaseAnonKey)

      // Fetch user profile
      console.log("Fetching user profile")
      const { data: profileData, error: profileError } = await supabase
        .from("users")
        .select("*")
        .eq("user_id", user.id)
        .single()

      if (profileError) {
        console.error("Error fetching profile:", profileError)
        throw profileError
      }

      console.log("Profile data received:", profileData)
      setUserProfile(profileData)
      setFullName(profileData?.full_name || "")

      // Fetch stats directly
      console.log("Fetching user stats")
      try {
        // Get ratings count
        const { count: ratingsCount, error: ratingsError } = await supabase
          .from("ratings")
          .select("rating_id", { count: "exact", head: true })
          .eq("user_id", user.id)

        if (ratingsError) {
          console.error("Error fetching ratings count:", ratingsError)
        }

        // Get favorites count
        const { count: favoritesCount, error: favoritesError } = await supabase
          .from("favorites")
          .select("favorite_id", { count: "exact", head: true })
          .eq("user_id", user.id)

        if (favoritesError) {
          console.error("Error fetching favorites count:", favoritesError)
        }

        // Get watchlist count
        const { count: watchlistCount, error: watchlistError } = await supabase
          .from("watchlist")
          .select("watchlist_id", { count: "exact", head: true })
          .eq("user_id", user.id)

        if (watchlistError) {
          console.error("Error fetching watchlist count:", watchlistError)
        }

        console.log("Stats fetched:", { ratingsCount, favoritesCount, watchlistCount })
        setUserStats({
          movies_watched: ratingsCount || 0,
          movies_in_favorites: favoritesCount || 0,
          movies_in_watchlist: watchlistCount || 0,
          top_genres: [],
          top_directors: [],
          top_actors: [],
        })
      } catch (statsError) {
        console.error("Error in stats fetching:", statsError)
        setUserStats({
          movies_watched: 0,
          movies_in_favorites: 0,
          movies_in_watchlist: 0,
          top_genres: [],
          top_directors: [],
          top_actors: [],
        })
      }
    } catch (err) {
      console.error("Error in fetchUserData:", err)
      setError(`Failed to load profile: ${err instanceof Error ? err.message : String(err)}`)
      toast({
        title: "Error",
        description: "Failed to load your profile. Please try again later.",
        variant: "destructive",
      })
    } finally {
      console.log("Finished fetching user data, setting isLoading to false")
      setIsLoading(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setIsUpdating(true)
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Supabase environment variables are missing")
      }

      const supabase = createClient(supabaseUrl, supabaseAnonKey)
      const { error } = await supabase.from("users").update({ full_name: fullName }).eq("user_id", user.id)

      if (error) {
        throw error
      }

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully",
      })

      // Update local state
      setUserProfile((prev: any) => ({ ...prev, full_name: fullName }))
    } catch (err) {
      console.error("Error updating profile:", err)
      toast({
        title: "Error",
        description: "Failed to update your profile",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (!user) return

    if (!confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      return
    }

    setIsDeleting(true)
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Supabase environment variables are missing")
      }

      const supabase = createClient(supabaseUrl, supabaseAnonKey)
      const { error } = await supabase.from("users").delete().eq("user_id", user.id)

      if (error) {
        throw error
      }

      // Log the user out
      logout()

      toast({
        title: "Account deleted",
        description: "Your account has been successfully deleted.",
      })

      // Redirect to the sign-in page
      router.push("/login")
    } catch (err) {
      console.error("Error deleting account:", err)
      toast({
        title: "Error",
        description: "Failed to delete your account. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  // Debug rendering
  console.log("Render state:", { isUserLoading, isLoading, hasError: !!error, hasProfile: !!userProfile })

  // Show loading state
  if (isUserLoading || isLoading) {
    return (
      <div className="min-h-screen bg-black">
        <Navbar />
        <div className="container mx-auto px-4 py-20 flex flex-col items-center justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full mb-4"></div>
          <p className="text-white">Loading profile data...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-black">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <Card className="bg-gray-800/40 border-gray-700">
            <CardContent className="p-6">
              <div className="text-center">
                <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Error Loading Profile</h2>
                <p className="text-gray-300 mb-4">{error}</p>
                <Button onClick={() => window.location.reload()} className="bg-primary hover:bg-primary/90">
                  Try Again
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Show not logged in state
  if (!user) {
    return (
      <div className="min-h-screen bg-black">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <Card className="bg-gray-800/40 border-gray-700">
            <CardContent className="p-6">
              <div className="text-center">
                <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Not Logged In</h2>
                <p className="text-gray-300 mb-4">You need to be logged in to view your profile.</p>
                <Button
                  onClick={() => router.push("/login?redirect=profile")}
                  className="bg-primary hover:bg-primary/90"
                >
                  Log In
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <Navbar />

      <div className="container mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold text-white mb-8">My Profile</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* User Profile */}
          <div className="lg:col-span-1">
            <Card className="bg-gray-800/40 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Profile Information</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-gray-300">
                      Username
                    </Label>
                    <div className="flex items-center">
                      <User className="text-gray-400 mr-2" size={18} />
                      <Input
                        id="username"
                        value={userProfile?.username || ""}
                        disabled
                        className="bg-gray-900/50 border-gray-700"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-gray-300">
                      Email
                    </Label>
                    <div className="flex items-center">
                      <Mail className="text-gray-400 mr-2" size={18} />
                      <Input
                        id="email"
                        value={userProfile?.email || ""}
                        disabled
                        className="bg-gray-900/50 border-gray-700"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-gray-300">
                      Full Name
                    </Label>
                    <Input
                      id="fullName"
                      type="text"
                      placeholder="Flan Alflani"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="bg-gray-900/50 border-gray-700"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="joinDate" className="text-gray-300">
                      Member Since
                    </Label>
                    <div className="flex items-center">
                      <Calendar className="text-gray-400 mr-2" size={18} />
                      <Input
                        id="joinDate"
                        value={
                          userProfile?.join_date ? new Date(userProfile.join_date).toLocaleDateString() : "Unknown"
                        }
                        disabled
                        className="bg-gray-900/50 border-gray-700"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-primary hover:bg-primary/90 text-white"
                    disabled={isUpdating}
                  >
                    {isUpdating ? (
                      <>
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Updating...
                      </>
                    ) : (
                      "Update Profile"
                    )}
                  </Button>
                </form>
                <Link href="/forgot-password?from=profile">
                  <Button variant="ghost" className="text-gray-300 hover:text-white mt-2">
                    Reset Password
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* User Stats */}
          <div className="lg:col-span-2">
            <Card className="bg-gray-800/40 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Movie Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                {userStats ? (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                      <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 flex items-center">
                        <div className="bg-primary/20 p-3 rounded-full mr-4">
                          <Star className="text-primary" size={24} />
                        </div>
                        <div>
                          <p className="text-gray-400 text-sm">Movies Rated</p>
                          <p className="text-white text-2xl font-bold">{userStats.movies_watched || 0}</p>
                        </div>
                      </div>

                      <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 flex items-center">
                        <div className="bg-red-500/20 p-3 rounded-full mr-4">
                          <Heart className="text-red-500" size={24} />
                        </div>
                        <div>
                          <p className="text-gray-400 text-sm">Favorites</p>
                          <p className="text-white text-2xl font-bold">{userStats.movies_in_favorites || 0}</p>
                        </div>
                      </div>

                      <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 flex items-center">
                        <div className="bg-blue-500/20 p-3 rounded-full mr-4">
                          <ListChecks className="text-blue-500" size={24} />
                        </div>
                        <div>
                          <p className="text-gray-400 text-sm">Watchlist</p>
                          <p className="text-white text-2xl font-bold">{userStats.movies_in_watchlist || 0}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 mb-8">
                      <div className="flex items-center mb-3">
                        <Award className="text-yellow-500 mr-3" size={24} />
                        <div>
                          <div className="text-gray-400 text-sm">Your Rank</div>
                          <div className="flex items-center">
                            <span className="text-xl font-bold text-white mr-2">
                              {getUserRank(userStats.movies_watched).emoji}{" "}
                              {getUserRank(userStats.movies_watched).title}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Progress bar for next rank */}
                      {(() => {
                        const currentCount = userStats.movies_watched
                        const currentRank = getUserRank(currentCount)
                        let nextRankThreshold = 0
                        let nextRankTitle = ""

                        if (currentCount < 5) nextRankThreshold = 5
                        else if (currentCount < 10) nextRankThreshold = 10
                        else if (currentCount < 20) nextRankThreshold = 20
                        else if (currentCount < 35) nextRankThreshold = 35
                        else if (currentCount < 50) nextRankThreshold = 50
                        else if (currentCount < 75) nextRankThreshold = 75
                        else if (currentCount < 100) nextRankThreshold = 100
                        else if (currentCount < 150) nextRankThreshold = 150
                        else if (currentCount < 200) nextRankThreshold = 200
                        else nextRankThreshold = 0 // Already at max rank

                        if (nextRankThreshold > 0) {
                          nextRankTitle = getUserRank(nextRankThreshold).title
                          const prevRankThreshold =
                            currentCount < 5
                              ? 0
                              : currentCount < 10
                                ? 5
                                : currentCount < 20
                                  ? 10
                                  : currentCount < 35
                                    ? 20
                                    : currentCount < 50
                                      ? 35
                                      : currentCount < 75
                                        ? 50
                                        : currentCount < 100
                                          ? 75
                                          : currentCount < 150
                                            ? 100
                                            : currentCount < 200
                                              ? 150
                                              : 200

                          const progress =
                            ((currentCount - prevRankThreshold) / (nextRankThreshold - prevRankThreshold)) * 100
                          const moviesLeft = nextRankThreshold - currentCount

                          return (
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-400">{currentRank.title}</span>
                                <span className="text-gray-400">{nextRankTitle}</span>
                              </div>
                              <div className="w-full bg-gray-700 rounded-full h-2.5">
                                <div
                                  className="bg-yellow-500 h-2.5 rounded-full"
                                  style={{ width: `${progress}%` }}
                                ></div>
                              </div>
                              <div className="text-xs text-gray-400 mt-2 text-center">
                                {moviesLeft} more {moviesLeft === 1 ? "movie" : "movies"} to reach {nextRankTitle}
                              </div>
                            </div>
                          )
                        } else {
                          return (
                            <div className="text-center text-sm text-yellow-400">
                              Congratulations! You've reached the highest rank!
                            </div>
                          )
                        }
                      })()}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-300">Loading statistics...</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Delete Account Button */}
        <Button
          variant="destructive"
          className="bg-red-600 hover:bg-red-700 text-white mt-8 w-full"
          onClick={handleDeleteAccount}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <>
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
              Deleting Account...
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 mr-2" />
              Delete Account
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
