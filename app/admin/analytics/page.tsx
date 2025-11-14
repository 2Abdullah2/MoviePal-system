"use client"

import { useState } from "react"
import { Navbar } from "@/components/navbar"
import AdminNav from "@/components/admin/admin-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Users, Film, Star, Calendar, TrendingUp, BarChart3, Heart, BookmarkCheck } from "lucide-react"
import { getAdminAnalytics } from "@/app/actions/admin-actions"

interface AnalyticsData {
  totalUsers: number
  totalMovies: number
  totalRatings: number
  totalFavorites: number
  totalWatchlist: number
  newUsersThisMonth: number
  topRatedMovies: {
    movie_id: number
    movie_title: string
    avg_rating: number
    rating_count: number
  }[]
  mostFavoritedMovies: {
    movie_id: number
    movie_title: string
    favorite_count: number
  }[]
  mostWatchlistedMovies: {
    movie_id: number
    movie_title: string
    watchlist_count: number
  }[]
  recentActivity: {
    type: string
    username: string
    movie_title: string
    date: string
  }[]
}

export default function AdminAnalyticsPage() {
  const { toast } = useToast()
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  async function getAnalyticsData() {
    setIsLoading(true)
    try {
      const data = await getAdminAnalytics()
      setAnalytics(data)
    } catch (error) {
      console.error("Error fetching analytics:", error)
      toast({
        title: "Error",
        description: "Failed to load analytics data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-64 flex-shrink-0">
            <AdminNav />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white mb-6">Analytics Dashboard</h1>

            {isLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
              </div>
            ) : analytics ? (
              <div className="space-y-8">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="bg-black/60 border-gray-800">
                    <CardContent className="pt-6">
                      <div className="flex items-center">
                        <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mr-4">
                          <Users className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Total Users</p>
                          <h3 className="text-2xl font-bold text-white">{analytics.totalUsers}</h3>
                          <p className="text-xs text-green-500">+{analytics.newUsersThisMonth} this month</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-black/60 border-gray-800">
                    <CardContent className="pt-6">
                      <div className="flex items-center">
                        <div className="w-12 h-12 bg-blue-900/20 rounded-full flex items-center justify-center mr-4">
                          <Film className="h-6 w-6 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Total Movies</p>
                          <h3 className="text-2xl font-bold text-white">{analytics.totalMovies}</h3>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-black/60 border-gray-800">
                    <CardContent className="pt-6">
                      <div className="flex items-center">
                        <div className="w-12 h-12 bg-yellow-900/20 rounded-full flex items-center justify-center mr-4">
                          <Star className="h-6 w-6 text-yellow-500" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">Total Ratings</p>
                          <h3 className="text-2xl font-bold text-white">{analytics.totalRatings}</h3>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-black/60 border-gray-800">
                    <CardContent className="pt-6">
                      <div className="flex items-center">
                        <div className="w-12 h-12 bg-green-900/20 rounded-full flex items-center justify-center mr-4">
                          <TrendingUp className="h-6 w-6 text-green-500" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-400">User Engagement</p>
                          <h3 className="text-2xl font-bold text-white">
                            {analytics.totalFavorites + analytics.totalWatchlist}
                          </h3>
                          <p className="text-xs text-gray-400">
                            {analytics.totalFavorites} favorites, {analytics.totalWatchlist} watchlist
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Detailed Analytics */}
                <Tabs defaultValue="movies" className="w-full">
                  <TabsList className="bg-gray-900 border-gray-800">
                    <TabsTrigger value="movies" className="data-[state=active]:bg-primary">
                      Movies
                    </TabsTrigger>
                    <TabsTrigger value="users" className="data-[state=active]:bg-primary">
                      Users
                    </TabsTrigger>
                    <TabsTrigger value="activity" className="data-[state=active]:bg-primary">
                      Recent Activity
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="movies">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Top Rated Movies */}
                      <Card className="bg-black/60 border-gray-800">
                        <CardHeader>
                          <CardTitle className="text-white flex items-center">
                            <Star className="h-5 w-5 mr-2 text-yellow-500" />
                            Top Rated Movies
                          </CardTitle>
                          <CardDescription>Movies with the highest average ratings</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {analytics.topRatedMovies.map((movie, index) => (
                              <div key={movie.movie_id} className="flex items-center justify-between">
                                <div className="flex items-center">
                                  <div className="w-6 h-6 rounded-full bg-gray-800 flex items-center justify-center mr-3 text-xs text-gray-400">
                                    {index + 1}
                                  </div>
                                  <span className="text-white">{movie.movie_title}</span>
                                </div>
                                <div className="flex items-center">
                                  <Star className="h-4 w-4 text-yellow-500 mr-1" />
                                  <span className="text-white">{movie.avg_rating.toFixed(1)}</span>
                                  <span className="text-gray-500 text-xs ml-2">({movie.rating_count} ratings)</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Most Favorited Movies */}
                      <Card className="bg-black/60 border-gray-800">
                        <CardHeader>
                          <CardTitle className="text-white flex items-center">
                            <Heart className="h-5 w-5 mr-2 text-red-500" />
                            Most Favorited Movies
                          </CardTitle>
                          <CardDescription>Movies added to favorites most often</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {analytics.mostFavoritedMovies.map((movie, index) => (
                              <div key={movie.movie_id} className="flex items-center justify-between">
                                <div className="flex items-center">
                                  <div className="w-6 h-6 rounded-full bg-gray-800 flex items-center justify-center mr-3 text-xs text-gray-400">
                                    {index + 1}
                                  </div>
                                  <span className="text-white">{movie.movie_title}</span>
                                </div>
                                <div className="flex items-center">
                                  <Heart className="h-4 w-4 text-red-500 mr-1" />
                                  <span className="text-white">{movie.favorite_count}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="users">
                    <Card className="bg-black/60 border-gray-800">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center">
                          <Users className="h-5 w-5 mr-2 text-blue-500" />
                          User Statistics
                        </CardTitle>
                        <CardDescription>Overview of user activity and engagement</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-gray-900/50 p-4 rounded-lg">
                            <p className="text-sm text-gray-400 mb-1">New Users (This Month)</p>
                            <h3 className="text-xl font-bold text-white">{analytics.newUsersThisMonth}</h3>
                          </div>
                          <div className="bg-gray-900/50 p-4 rounded-lg">
                            <p className="text-sm text-gray-400 mb-1">Average Ratings per User</p>
                            <h3 className="text-xl font-bold text-white">
                              {(analytics.totalRatings / analytics.totalUsers).toFixed(1)}
                            </h3>
                          </div>
                          <div className="bg-gray-900/50 p-4 rounded-lg">
                            <p className="text-sm text-gray-400 mb-1">Engagement Rate</p>
                            <h3 className="text-xl font-bold text-white">
                              {(
                                ((analytics.totalFavorites + analytics.totalWatchlist) / analytics.totalUsers) *
                                100
                              ).toFixed(1)}
                              %
                            </h3>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="activity">
                    <Card className="bg-black/60 border-gray-800">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center">
                          <Calendar className="h-5 w-5 mr-2 text-green-500" />
                          Recent Activity
                        </CardTitle>
                        <CardDescription>Latest user interactions with the platform</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {analytics.recentActivity.map((activity, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between border-b border-gray-800 pb-3"
                            >
                              <div className="flex items-center">
                                <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center mr-3">
                                  {activity.type === "rating" && <Star className="h-4 w-4 text-yellow-500" />}
                                  {activity.type === "favorite" && <Heart className="h-4 w-4 text-red-500" />}
                                  {activity.type === "watchlist" && <BookmarkCheck className="h-4 w-4 text-blue-500" />}
                                </div>
                                <div>
                                  <p className="text-white">
                                    <span className="font-medium">{activity.username}</span>{" "}
                                    {activity.type === "rating" && "rated"}
                                    {activity.type === "favorite" && "favorited"}
                                    {activity.type === "watchlist" && "added to watchlist"}{" "}
                                    <span className="font-medium">{activity.movie_title}</span>
                                  </p>
                                  <p className="text-xs text-gray-500">{new Date(activity.date).toLocaleString()}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            ) : (
              <div className="text-center py-12 bg-black/40 rounded-lg border border-gray-800">
                <BarChart3 className="h-16 w-16 text-gray-700 mx-auto mb-4" />
                <h2 className="text-xl font-medium text-white mb-2">No Analytics Data Available</h2>
                <p className="text-gray-400">There is no analytics data available at this time.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
