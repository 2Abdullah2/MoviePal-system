"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { MovieGrid } from "@/components/movie-grid"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function RecommendationsPage() {
  const [movies, setMovies] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const router = useRouter()

  useEffect(() => {
    // Check if user is logged in using localStorage
    const storedUser = localStorage.getItem("user")
    const isLoggedIn = !!storedUser
    setIsAuthenticated(isLoggedIn)

    const fetchMovies = async () => {
      try {
        setIsLoading(true)
        setError(null)

        // Use different endpoints based on authentication status
        const endpoint = isLoggedIn ? "/api/recommendations/personalized" : "/api/movies?limit=30"

        console.log(`Fetching from endpoint: ${endpoint}, User logged in: ${isLoggedIn}`)

        const response = await fetch(endpoint, {
          headers: {
            // If logged in, include user ID in headers
            ...(isLoggedIn && {
              "x-user-id": JSON.parse(storedUser!).id,
            }),
          },
        })

        if (!response.ok) {
          throw new Error(`Error: ${response.status}`)
        }

        const data = await response.json()
        console.log("API Response:", data)

        // Handle different response formats
        let moviesList: any[] = []

        if (isLoggedIn) {
          // Personalized recommendations endpoint returns { movies: [...], isAuthenticated: boolean }
          moviesList = data.movies || []
        } else {
          // Movies endpoint returns { movies: [...], totalCount: number, limit: number, offset: number }
          moviesList = data.movies || []
        }

        console.log(`Found ${moviesList.length} movies`)
        setMovies(moviesList)
      } catch (err) {
        console.error("Failed to fetch movies:", err)
        setError("Failed to load recommendations. Please try again later.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchMovies()
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-black">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-4">
          {isAuthenticated ? "Your Personalized Recommendations" : "Movie Recommendations"}
        </h1>
        <p className="text-gray-400 mb-8">
          {isAuthenticated
            ? "Tailored movie suggestions based on your preferences, ratings, and mood."
            : "Discover popular movies. Sign in to get personalized recommendations."}
        </p>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {Array(10)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="aspect-[2/3] bg-gray-800 rounded-lg animate-pulse"></div>
              ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
            <h2 className="text-xl font-medium text-white mb-2">Failed to Load Recommendations</h2>
            <p className="text-gray-400 mb-6">{error}</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        ) : movies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            {isAuthenticated ? (
              <>
                <h2 className="text-xl font-medium text-white mb-2">No Recommendations Yet</h2>
                <p className="text-gray-400 mb-6 text-center max-w-md">
                  Rate more movies to get personalized recommendations tailored to your taste.
                </p>
                <Link href="/rate-movies">
                  <Button>Start Rating Movies</Button>
                </Link>
              </>
            ) : (
              <>
                <h2 className="text-xl font-medium text-white mb-2">No Movies Found</h2>
                <p className="text-gray-400 mb-6">This could be due to a database issue.</p>
                <Button onClick={() => window.location.reload()}>Try Again</Button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-white">
                {isAuthenticated ? "Your Personalized Picks" : "Popular Movies"}
              </h2>
            </div>
            <MovieGrid movies={movies} />

            {!isAuthenticated && (
              <div className="mt-10 p-6 border border-gray-800 rounded-lg bg-gray-900/50 text-center">
                <h3 className="text-lg font-medium text-white mb-2">Want Personalized Recommendations?</h3>
                <p className="text-gray-400 mb-4">
                  Sign in to get movie recommendations tailored to your taste and preferences.
                </p>
                <Link href="/login">
                  <Button>Sign In</Button>
                </Link>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
