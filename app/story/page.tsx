"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Search, BookOpen, Film, Sparkles } from "lucide-react"
import { MovieGrid } from "@/components/movie-grid"
import { useToast } from "@/hooks/use-toast"

interface Movie {
  id: number
  title: string
  posterPath: string
  voteAverage: number
  releaseDate: string
  match_level?: string
}

export default function StoryPage() {
  // Refs to prevent infinite loops
  const initializedRef = useRef(false)
  const lastQueryRef = useRef<string | null>(null)

  // Hooks
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  // Get query from URL
  const queryParam = searchParams?.get("query") || ""

  // State
  const [storyDescription, setStoryDescription] = useState("")
  const [movies, setMovies] = useState<Movie[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  // Initialize from URL only once and handle URL changes
  useEffect(() => {
    // Only set the story description from URL on first load
    // or when the URL query changes and doesn't match what the user is typing
    if (!initializedRef.current) {
      setStoryDescription(queryParam)
      initializedRef.current = true
      lastQueryRef.current = queryParam

      // If we have a query, fetch results
      if (queryParam) {
        fetchMovies(queryParam)
      }
    } else if (queryParam !== lastQueryRef.current) {
      // Only update if the query has changed
      lastQueryRef.current = queryParam

      // Don't update the textarea if user is in the middle of typing
      // Only update if the textarea is empty or matches the previous query
      if (storyDescription === "" || storyDescription === lastQueryRef.current) {
        setStoryDescription(queryParam)
      }

      if (queryParam) {
        fetchMovies(queryParam)
      }
    }
  }, [queryParam])

  // Handle text input change
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setStoryDescription(e.target.value)
  }

  // Fetch movies function
  const fetchMovies = async (query: string) => {
    if (!query) return

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/story-recommendations?query=${encodeURIComponent(query)}`)

      if (!response.ok) {
        const errorText = await response.text()
        let errorMessage = "Failed to fetch recommendations"

        try {
          const errorData = JSON.parse(errorText)
          errorMessage = errorData.error || errorMessage
        } catch (parseError) {
          errorMessage = errorText || errorMessage
        }

        throw new Error(errorMessage)
      }

      const data = await response.json()

      const formattedMovies = data.map((item: any) => ({
        id: item.movie.id,
        title: item.movie.movie_title,
        posterPath: item.movie.posterPath || "/placeholder.svg",
        voteAverage: item.movie.voteAverage || 0,
        releaseDate: item.movie.releaseDate || "",
        match_level: item.match_level,
      }))

      setMovies(formattedMovies)
      setHasSearched(true)

      if (formattedMovies.length === 0) {
        toast({
          title: "No movies found",
          description: "Try different story elements or keywords",
          variant: "destructive",
        })
      }
    } catch (err: any) {
      console.error("Error fetching story recommendations:", err)
      setError(err.message)
      toast({
        title: "Error",
        description: `Failed to fetch recommendations: ${err.message}`,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Form submission handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!storyDescription.trim()) return

    router.push(`/story?query=${encodeURIComponent(storyDescription)}`)
  }

  // Example story prompts
  const examplePrompts = [
    "A coming-of-age story about friendship and adventure",
    "A thrilling heist with unexpected twists",
    "A heartwarming tale of family reconciliation",
    "A journey through space with alien encounters",
  ]

  const handleExampleClick = (prompt: string) => {
    setStoryDescription(prompt)
    router.push(`/story?query=${encodeURIComponent(prompt)}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-black to-gray-900">
      <Navbar />

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Hero section */}
          <div className="text-center mb-10">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
              Find Movies by Story Elements
            </h1>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Describe the type of story you're looking for, and we'll find movies that match your narrative
              preferences.
            </p>
          </div>

          {/* Input card with visual enhancements */}
          <Card className="mb-12 overflow-hidden border-0 shadow-xl bg-gradient-to-br from-gray-800 to-gray-900">
            <div className="absolute inset-0 bg-[url('/cinematic-story-path.png')] opacity-10 bg-cover bg-center"></div>
            <CardContent className="relative p-6 md:p-8">
              <div className="flex items-center mb-6">
                <BookOpen className="h-6 w-6 mr-3 text-white" />
                <h2 className="text-2xl font-semibold">Tell Us Your Story</h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="storyDescription" className="text-lg">
                    Story Description
                  </Label>
                  <Textarea
                    id="storyDescription"
                    name="storyDescription"
                    placeholder="Describe the type of story you're looking for..."
                    value={storyDescription}
                    onChange={handleInputChange}
                    className="min-h-[120px] bg-gray-800/80 border-gray-700 focus:border-white text-white placeholder:text-gray-500"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-6 text-lg bg-gradient-to-r from-gray-100 to-gray-300 text-gray-900 hover:from-white hover:to-gray-200 transition-all duration-300"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin h-5 w-5 border-2 border-gray-900 border-t-transparent rounded-full mr-3"></div>
                      Finding Movies...
                    </>
                  ) : (
                    <>
                      <Search className="mr-3 h-5 w-5" />
                      Find Movies
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Example prompts */}
          {!hasSearched && (
            <div className="mb-16">
              <div className="flex items-center mb-4">
                <Sparkles className="h-5 w-5 mr-2 text-gray-400" />
                <h3 className="text-xl font-semibold text-gray-300">Try these examples</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {examplePrompts.map((prompt, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    onClick={() => handleExampleClick(prompt)}
                    className="justify-start text-left h-auto py-3 px-4 border-gray-700 hover:bg-gray-800 hover:text-white transition-colors"
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Results section with improved styling */}
          <div className="min-h-[300px]">
            {isLoading && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="relative w-20 h-20">
                  <div className="absolute inset-0 border-4 border-gray-700 border-t-white rounded-full animate-spin"></div>
                  <Film className="absolute inset-0 m-auto h-8 w-8 text-gray-400" />
                </div>
                <p className="mt-6 text-gray-400 text-lg">Finding movies that match your story...</p>
              </div>
            )}

            {!isLoading && error && (
              <div className="text-center py-12 px-4">
                <div className="bg-red-900/20 border border-red-800 rounded-lg p-6 max-w-xl mx-auto">
                  <p className="text-red-400 font-semibold text-lg mb-2">
                    There was an error loading movie recommendations:
                  </p>
                  <p className="font-mono text-sm mt-2 bg-gray-800/80 p-3 rounded text-red-300">{error}</p>
                  <p className="mt-4 text-gray-400">Please try again with a different query.</p>
                </div>
              </div>
            )}

            {!isLoading && !error && movies.length > 0 && (
              <div className="fade-in">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-2">
                  <div>
                    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                      Recommended Movies
                    </h2>
                    <p className="text-gray-400 mt-1">Based on your story description</p>
                  </div>
                  <div className="px-4 py-2 bg-gray-800/80 rounded-full text-gray-300 text-sm">
                    Found {movies.length} movies matching your story
                  </div>
                </div>

                <MovieGrid movies={movies} />
              </div>
            )}

            {!isLoading && !error && hasSearched && movies.length === 0 && (
              <div className="text-center py-16 px-4">
                <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-8 max-w-xl mx-auto">
                  <Film className="h-12 w-12 mx-auto text-gray-600 mb-4" />
                  <p className="text-gray-300 text-xl font-semibold">No movies found matching your description.</p>
                  <p className="text-gray-400 mt-2">Try different keywords or story elements.</p>
                  <div className="mt-6">
                    <Button
                      variant="outline"
                      onClick={() => setStoryDescription("")}
                      className="border-gray-700 hover:bg-gray-800"
                    >
                      Try a different story
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
