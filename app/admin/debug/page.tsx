"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import AdminNav from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { AlertCircle } from "lucide-react"

export default function MoodDebugPage() {
  const [stats, setStats] = useState<any>(null)
  const [sampleMovies, setSampleMovies] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/admin/debug/mood-stats")

      if (!response.ok) {
        throw new Error(`Failed to fetch stats: ${response.status}`)
      }

      const data = await response.json()

      if (data.stats) {
        setStats(data.stats)
      } else if (data.error) {
        throw new Error(data.error)
      } else {
        setStats({
          total_movies: 0,
          movies_with_affects: 0,
          movies_with_zero_affects: 0,
          avg_positive_affect: 0,
          avg_negative_affect: 0,
        })
      }

      setSampleMovies(data.sampleMovies || [])
    } catch (err) {
      console.error("Error fetching stats:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch movie affect statistics")
      toast({
        title: "Error",
        description: "Failed to fetch movie affect statistics",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateAffects = async () => {
    setIsUpdating(true)
    try {
      // Execute the SQL to update movie affects
      const response = await fetch("/api/admin/update-affects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sql: `SELECT update_random_affects();`,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update movie affects")
      }

      toast({
        title: "Success",
        description: "Movie affect values have been updated",
      })

      // Refresh stats
      await fetchStats()
    } catch (error) {
      console.error("Error updating affects:", error)
      toast({
        title: "Error",
        description: "Failed to update movie affect values",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(false)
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
            <h1 className="text-2xl font-bold text-white mb-6">Mood Matching Debug</h1>

            <Card className="mb-8 bg-black/60 border-gray-800">
              <CardHeader>
                <CardTitle className="text-white">Movie Affect Statistics</CardTitle>
                <CardDescription>This page helps diagnose issues with the mood matching system</CardDescription>
              </CardHeader>
              <CardContent>
                {error && (
                  <div className="bg-red-900/20 border border-red-900/50 rounded-lg p-4 mb-6 flex items-start">
                    <AlertCircle className="text-red-500 mt-0.5 mr-3 flex-shrink-0" />
                    <div>
                      <p className="text-red-400 text-sm">{error}</p>
                    </div>
                  </div>
                )}

                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="bg-gray-800/40 p-4 rounded-lg">
                        <h3 className="text-lg font-medium mb-2">Total Movies</h3>
                        <p className="text-2xl font-bold">{stats?.total_movies || 0}</p>
                      </div>

                      <div className="bg-gray-800/40 p-4 rounded-lg">
                        <h3 className="text-lg font-medium mb-2">Movies with Affect Values</h3>
                        <p className="text-2xl font-bold">{stats?.movies_with_affects || 0}</p>
                        <p className="text-sm text-gray-400 mt-1">
                          {stats?.total_movies
                            ? `${Math.round((stats.movies_with_affects / stats.total_movies) * 100)}% of total`
                            : "0% of total"}
                        </p>
                      </div>

                      <div className="bg-gray-800/40 p-4 rounded-lg">
                        <h3 className="text-lg font-medium mb-2">Movies Missing Affects</h3>
                        <p className="text-2xl font-bold">
                          {stats?.total_movies && stats?.movies_with_affects
                            ? stats.total_movies - stats.movies_with_affects
                            : "N/A"}
                        </p>
                      </div>
                    </div>

                    {stats?.avg_positive_affect !== undefined && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div className="bg-gray-800/40 p-4 rounded-lg">
                          <h3 className="text-lg font-medium mb-2">Positive Affect</h3>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <p className="text-sm text-gray-400">Average</p>
                              <p className="text-xl font-bold">{Number(stats.avg_positive_affect).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-400">Min</p>
                              <p className="text-xl font-bold">{Number(stats.min_positive_affect).toFixed(1)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-400">Max</p>
                              <p className="text-xl font-bold">{Number(stats.max_positive_affect).toFixed(1)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gray-800/40 p-4 rounded-lg">
                          <h3 className="text-lg font-medium mb-2">Negative Affect</h3>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <p className="text-sm text-gray-400">Average</p>
                              <p className="text-xl font-bold">{Number(stats.avg_negative_affect).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-400">Min</p>
                              <p className="text-xl font-bold">{Number(stats.min_negative_affect).toFixed(1)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-400">Max</p>
                              <p className="text-xl font-bold">{Number(stats.max_negative_affect).toFixed(1)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mb-6">
                      <h3 className="text-lg font-medium mb-2">Sample Movies with Affect Values</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full bg-gray-800/40 rounded-lg">
                          <thead>
                            <tr className="border-b border-gray-700">
                              <th className="px-4 py-2 text-left">ID</th>
                              <th className="px-4 py-2 text-left">Title</th>
                              <th className="px-4 py-2 text-center">Positive Affect</th>
                              <th className="px-4 py-2 text-center">Negative Affect</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sampleMovies.length > 0 ? (
                              sampleMovies.map((movie) => (
                                <tr key={movie.movie_id} className="border-b border-gray-700">
                                  <td className="px-4 py-2">{movie.movie_id}</td>
                                  <td className="px-4 py-2">{movie.movie_title}</td>
                                  <td className="px-4 py-2 text-center">
                                    {movie.positive_affect !== null ? (
                                      Number(movie.positive_affect).toFixed(1)
                                    ) : (
                                      <span className="text-red-500">NULL</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2 text-center">
                                    {movie.negative_affect !== null ? (
                                      Number(movie.negative_affect).toFixed(1)
                                    ) : (
                                      <span className="text-red-500">NULL</span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={4} className="px-4 py-4 text-center text-gray-400">
                                  No sample movies available
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="flex justify-between">
                      <Button onClick={fetchStats} variant="outline" disabled={isLoading}>
                        Refresh Stats
                      </Button>

                      <Button
                        onClick={handleUpdateAffects}
                        disabled={isUpdating}
                        className="bg-primary hover:bg-primary/90"
                      >
                        {isUpdating ? (
                          <>
                            <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                            Updating...
                          </>
                        ) : (
                          "Update Movie Affects"
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="bg-black/60 border-gray-800">
              <CardHeader>
                <CardTitle className="text-white">Troubleshooting Guide</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">Problem: Default Values (10, 10)</h3>
                    <p className="text-gray-300 mb-2">
                      If you're seeing default values of 10 and 10 for movie affects, it means your movies don't have
                      proper affect values in the database.
                    </p>
                    <p className="text-gray-300">
                      Solution: Click the "Update Movie Affects" button above to populate random affect values for all
                      movies.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">Problem: No Recommendations</h3>
                    <p className="text-gray-300 mb-2">
                      If you're not getting any recommendations, it could be because:
                    </p>
                    <ul className="list-disc pl-5 text-gray-300 space-y-1">
                      <li>No movies have affect values</li>
                      <li>The API is not receiving your mood scores correctly</li>
                      <li>There's an error in the matching algorithm</li>
                    </ul>
                    <p className="text-gray-300 mt-2">
                      Solution: Check the browser console and server logs for errors. Make sure movies have affect
                      values.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">Problem: Poor Recommendations</h3>
                    <p className="text-gray-300 mb-2">
                      If recommendations don't seem to match your mood, it could be because:
                    </p>
                    <ul className="list-disc pl-5 text-gray-300 space-y-1">
                      <li>The affect values in the database are random or inaccurate</li>
                      <li>The matching algorithm needs tuning</li>
                    </ul>
                    <p className="text-gray-300 mt-2">
                      Solution: In a production system, you would want to manually curate affect values for movies or
                      use a machine learning model to predict them.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
