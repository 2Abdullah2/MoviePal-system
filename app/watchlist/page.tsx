"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { useUser } from "@/contexts/user-context"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import Image from "next/image"
import Link from "next/link"
import { X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function WatchlistPage() {
  const { user, isLoading: isUserLoading } = useUser()
  const [watchlist, setWatchlist] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClientComponentClient()
  const [imageError, setImageError] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const fetchWatchlist = async () => {
      if (!user) {
        if (!isUserLoading) {
          router.push("/login?redirect=watchlist")
        }
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        console.log("Fetching watchlist for user:", user.id)

        // Direct query with join to get watchlist with movie details
        const { data, error: queryError } = await supabase
          .from("watchlist")
          .select(`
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

        if (queryError) {
          console.error("Database query error:", queryError)
          throw new Error("Failed to fetch watchlist from database")
        }

        console.log("Raw watchlist data:", data)

        if (!data || data.length === 0) {
          console.log("No watchlist items found")
          setWatchlist([])
          return
        }

        // Transform the data
        const moviesList = data
          .filter((item) => item.movies) // Filter out any items without movie data
          .map((item) => ({
            id: item.movies.movie_id,
            title: item.movies.movie_title,
            posterPath: item.movies.poster_path,
            releaseDate: item.movies.release_date,
            voteAverage: item.movies.vote_average,
          }))

        console.log("Transformed watchlist:", moviesList)
        setWatchlist(moviesList)
      } catch (err) {
        console.error("Error in watchlist page:", err)
        setError(err instanceof Error ? err.message : "Failed to load watchlist")
      } finally {
        setIsLoading(false)
      }
    }

    fetchWatchlist()
  }, [user, isUserLoading, router, supabase])

  const handleRemoveFromWatchlist = async (movieId: number, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!user) return

    try {
      const { error } = await supabase.from("watchlist").delete().eq("user_id", user.id).eq("movie_id", movieId)

      if (error) throw error

      // Update UI by removing the movie from watchlist
      setWatchlist(watchlist.filter((movie) => movie.id !== movieId))

      toast({
        title: "Removed from watchlist",
        description: "Movie has been removed from your watchlist",
      })
    } catch (err) {
      console.error("Error removing from watchlist:", err)
      toast({
        title: "Error",
        description: "Failed to remove from watchlist",
        variant: "destructive",
      })
    }
  }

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

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="container mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold text-white mb-8">My Watchlist</h1>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-8 text-center">
            <h2 className="text-xl font-medium text-white mb-2">Error Loading Watchlist</h2>
            <p className="text-red-400 mb-6">{error}</p>
            <Button onClick={() => window.location.reload()} className="bg-primary hover:bg-primary/90 text-white">
              Try Again
            </Button>
          </div>
        ) : watchlist.length === 0 ? (
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-8 text-center">
            <h2 className="text-xl font-medium text-white mb-2">Your watchlist is empty</h2>
            <p className="text-gray-400 mb-6">
              You haven't added any movies to your watchlist yet. Browse movies and click the plus icon to add them
              here.
            </p>
            <Button onClick={() => router.push("/discover")} className="bg-primary hover:bg-primary/90 text-white">
              Discover Movies
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {watchlist.map((movie) => (
              <div key={movie.id} className="relative">
                <Link href={`/movie/${movie.id}`}>
                  <div className="bg-gray-900 rounded-lg overflow-hidden transition-transform hover:scale-105 hover:shadow-xl">
                    <div className="aspect-[2/3] relative">
                      <Image
                        src={
                          movie.posterPath
                            ? movie.posterPath.startsWith("/")
                              ? `https://image.tmdb.org/t/p/w500${movie.posterPath}`
                              : movie.posterPath
                            : `/placeholder.svg?height=450&width=300&query=${encodeURIComponent(movie.title)}`
                        }
                        alt={movie.title || "Movie poster"}
                        fill
                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
                        className="object-cover"
                        onError={() => setImageError(true)}
                      />
                    </div>
                    <div className="p-3">
                      <h3 className="text-sm font-medium text-white truncate">{movie.title || "Untitled"}</h3>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-gray-400">
                          {movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : "N/A"}
                        </span>
                        {movie.voteAverage !== undefined && (
                          <span className="text-xs font-medium bg-yellow-600/20 text-yellow-500 px-1.5 py-0.5 rounded">
                            ★ {movie.voteAverage.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
                <button
                  onClick={(e) => handleRemoveFromWatchlist(movie.id, e)}
                  className="absolute top-2 right-2 bg-black/70 hover:bg-black text-white p-1 rounded-full"
                  aria-label="Remove from watchlist"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
