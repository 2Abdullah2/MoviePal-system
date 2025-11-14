"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import AdminNav from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { Input } from "@/components/ui/input"
import { RefreshCw, Plus, Film, Star, Pencil, Trash2, AlertCircle } from "lucide-react"
import { useDebounce } from "@/hooks/use-debounce"
import { useUser } from "@/contexts/user-context"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import Link from "next/link"
import { getAdminAnalytics } from "@/app/actions/admin-actions"

interface AdminStats {
  totalMovies: number
  totalRatings: number
  totalFavorites: number
  totalWatchlist: number
}

interface Movie {
  movie_id: number
  movie_title: string
  director: string
  release_date: string
  vote_average: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats>({
    totalMovies: 0,
    totalRatings: 0,
    totalFavorites: 0,
    totalWatchlist: 0,
  })
  const [movies, setMovies] = useState<Movie[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearchQuery = useDebounce(searchQuery, 300)
  const router = useRouter()
  const { toast } = useToast()
  const { user, isLoading: isUserLoading, isAdmin } = useUser()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    // Check if user is admin
    if (!isUserLoading && (!user || !isAdmin)) {
      router.push("/login?redirect=/admin")
      return
    }

    if (!isUserLoading && user && isAdmin) {
      fetchData()
    }
  }, [isUserLoading, user, isAdmin, router, page, limit])

  const fetchData = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Fetch analytics using the server action
      const analyticsResult = await getAdminAnalytics()
      setStats({
        totalMovies: analyticsResult.totalMovies || 0,
        totalRatings: analyticsResult.totalRatings || 0,
        totalFavorites: analyticsResult.totalFavorites || 0,
        totalWatchlist: analyticsResult.totalWatchlist || 0,
      })

      // Fetch movies
      const url = debouncedSearchQuery
        ? `/api/admin/movies?page=${page}&limit=${limit}&search=${encodeURIComponent(debouncedSearchQuery)}`
        : `/api/admin/movies?page=${page}&limit=${limit}`

      const moviesResponse = await fetch(url)
      if (!moviesResponse.ok) {
        throw new Error(`Failed to fetch movies: ${moviesResponse.statusText}`)
      }

      const moviesData = await moviesResponse.json()
      setMovies(moviesData.movies || [])
      setTotalPages(moviesData.totalPages || 1)
    } catch (err) {
      console.error("Error fetching data:", err)
      setError(`${err instanceof Error ? err.message : String(err)}`)
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        setIsLoading(true)
        const url = debouncedSearchQuery
          ? `/api/admin/movies?page=${page}&limit=${limit}&search=${encodeURIComponent(debouncedSearchQuery)}`
          : `/api/admin/movies?page=${page}&limit=${limit}`

        const response = await fetch(url)
        if (!response.ok) {
          throw new Error(`Failed to fetch movies: ${response.statusText}`)
        }

        const data = await response.json()
        setMovies(data.movies || [])
        setTotalPages(data.totalPages || 1)
      } catch (err) {
        console.error("Error searching movies:", err)
        setError(`${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setIsLoading(false)
      }
    }

    if (!isUserLoading && user && isAdmin) {
      fetchMovies()
    }
  }, [debouncedSearchQuery, isUserLoading, user, isAdmin, page, limit])

  const handleAddMovie = () => {
    router.push("/admin/add-movie")
  }

  const handleEditMovie = (movieId: number) => {
    router.push(`/admin/edit-movie/${movieId}`)
  }

  const handleDeleteMovie = async (movieId: number) => {
    if (confirm("Are you sure you want to delete this movie?")) {
      try {
        const response = await fetch(`/api/admin/movies/${movieId}`, {
          method: "DELETE",
        })

        if (!response.ok) {
          throw new Error("Failed to delete movie")
        }

        toast({
          title: "Success",
          description: "Movie deleted successfully",
        })

        // Refresh the movie list
        fetchData()
      } catch (err) {
        console.error("Error deleting movie:", err)
        toast({
          title: "Error",
          description: "Failed to delete movie",
          variant: "destructive",
        })
      }
    }
  }

  const handleRefresh = () => {
    fetchData()
  }

  // Format date to MM/DD/YYYY
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`
  }

  // Redirect or show access denied if not admin
  if (!isUserLoading && !isAdmin) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <Alert className="bg-red-900/20 border-red-900 text-red-300">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Access Denied</AlertTitle>
            <AlertDescription>You don't have permission to access the admin dashboard.</AlertDescription>
          </Alert>
        </div>
      </div>
    )
  }

  if (isUserLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-black text-white">
        <div className="animate-spin h-10 w-10 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-64 flex-shrink-0">
            <AdminNav />
          </div>

          <div className="flex-1">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-2xl font-bold text-white">Movie Management</h1>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading} title="Refresh data">
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
                <Link href="/admin/add-movie">
                  <Button className="bg-primary hover:bg-primary/90 text-white" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Movie
                  </Button>
                </Link>
              </div>
            </div>

            {/* Error display */}
            {error && (
              <Alert className="mb-6 bg-red-900/20 border-red-900 text-red-300">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Database Connection Error</AlertTitle>
                <AlertDescription>
                  {error}
                  <div className="mt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-red-900 text-red-300"
                      onClick={fetchData}
                      disabled={isLoading}
                    >
                      <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                      Retry Connection
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {isLoading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin h-10 w-10 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
              </div>
            ) : (
              <>
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-6">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-[#9D1217]/20 rounded-full flex items-center justify-center mr-4">
                        <Film className="h-6 w-6 text-[#9D1217]" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-400">Total Movies</p>
                        <h3 className="text-3xl font-bold text-white">{stats.totalMovies}</h3>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-6">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-yellow-600/20 rounded-full flex items-center justify-center mr-4">
                        <Star className="h-6 w-6 text-yellow-500" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-400">Total Ratings</p>
                        <h3 className="text-3xl font-bold text-white">{stats.totalRatings}</h3>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                  <Input
                    placeholder="Search movies..."
                    className="bg-gray-800/50 border-gray-700 text-white"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setPage(1) // Reset to first page on new search
                    }}
                  />
                </div>

                {/* Movie List */}
                {movies.length === 0 ? (
                  <div className="bg-black/60 border border-gray-800 rounded-lg p-8 text-center">
                    <Film className="h-12 w-12 mx-auto text-gray-600 mb-4" />
                    <h3 className="text-xl font-medium text-white mb-2">No Movies Found</h3>
                    <p className="text-gray-400 mb-6">
                      {error ? "Could not connect to the database." : "Your movie database is empty."}
                    </p>
                    <div className="flex justify-center gap-4">
                      {error ? (
                        <Button onClick={fetchData} disabled={isLoading}>
                          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                          Retry Connection
                        </Button>
                      ) : (
                        <Link href="/admin/add-movie">
                          <Button className="bg-[#9D1217] hover:bg-[#9D1217]/90 text-white">
                            <Plus className="h-4 w-4 mr-2" />
                            Add First Movie
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="bg-gray-900/50 border border-gray-800 rounded-lg overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-gray-800">
                              <th className="text-left p-4 text-gray-400 font-medium">Title</th>
                              <th className="text-left p-4 text-gray-400 font-medium">Director</th>
                              <th className="text-left p-4 text-gray-400 font-medium">Release Date</th>
                              <th className="text-left p-4 text-gray-400 font-medium">Rating</th>
                              <th className="text-right p-4 text-gray-400 font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {movies.map((movie) => (
                              <tr key={movie.movie_id} className="border-b border-gray-800 hover:bg-gray-800/30">
                                <td className="p-4">{movie.movie_title}</td>
                                <td className="p-4">{movie.director || "Unknown"}</td>
                                <td className="p-4">
                                  {movie.release_date ? formatDate(movie.release_date) : "Unknown"}
                                </td>
                                <td className="p-4">
                                  <div className="flex items-center">
                                    <Star className="h-4 w-4 text-yellow-500 mr-1" />
                                    {movie.vote_average?.toFixed(1) || "N/A"}
                                  </div>
                                </td>
                                <td className="p-4 text-right">
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      onClick={() => handleEditMovie(movie.movie_id)}
                                      variant="outline"
                                      size="sm"
                                      className="h-8 w-8 p-0 border-gray-700"
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      onClick={() => handleDeleteMovie(movie.movie_id)}
                                      variant="outline"
                                      size="sm"
                                      className="h-8 w-8 p-0 border-gray-700 hover:bg-red-900/20 hover:border-red-700"
                                    >
                                      <Trash2 className="h-4 w-4 text-red-500" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Pagination */}
                    <div className="flex justify-center mt-4">
                      <Button
                        onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                        disabled={page === 1 || isLoading}
                        variant="outline"
                        className="border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                      >
                        Previous
                      </Button>
                      <span className="mx-4 text-white flex items-center">
                        Page {page} of {totalPages}
                      </span>
                      <Button
                        onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                        disabled={page === totalPages || isLoading}
                        variant="outline"
                        className="border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                      >
                        Next
                      </Button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
