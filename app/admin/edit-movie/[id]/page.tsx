"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { ArrowLeft, Save, RefreshCw } from "lucide-react"

interface MovieData {
  movie_id: number
  movie_title: string
  director: string
  actors: string[]
  genres: string[]
  keywords: string[]
  overview: string
  release_date: string
  original_language: string
  vote_average: number
  positive_affect: number
  negative_affect: number
  poster_path: string
}

export default function EditMoviePage() {
  const params = useParams()
  const movieId = params.id
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [formData, setFormData] = useState<MovieData>({
    movie_id: 0,
    movie_title: "",
    director: "",
    actors: [],
    genres: [],
    keywords: [],
    overview: "",
    release_date: "",
    original_language: "en",
    vote_average: 0,
    positive_affect: 10,
    negative_affect: 10,
    poster_path: "",
  })

  const fetchMovie = async (skipCache = false) => {
    try {
      setIsLoading(true)
      setError(null)

      console.log(`Fetching movie ${movieId}... (retry: ${retryCount})`)

      // Add cache busting parameter and headers
      const cacheBuster = skipCache ? `?nocache=${Date.now()}` : ""
      const response = await fetch(`/api/admin/movies/${movieId}${cacheBuster}`, {
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
        // Add a longer timeout
        signal: AbortSignal.timeout(15000), // 15 seconds timeout
      })

      console.log(`Fetch response status: ${response.status}`)

      if (!response.ok) {
        let errorMessage = `Failed to load movie data: ${response.status}`
        try {
          const errorData = await response.json()
          if (errorData && errorData.error) {
            errorMessage = errorData.error
          }
        } catch (parseError) {
          console.error("Error parsing error response:", parseError)
          // Try to get text if JSON parsing fails
          try {
            const errorText = await response.text()
            console.log("Raw error response:", errorText)
            if (errorText) {
              // Check if it contains "Too many requests" or similar
              if (errorText.includes("Too many")) {
                errorMessage = "Rate limit exceeded. Please try again later."
              } else {
                errorMessage = `Server error: ${errorText.substring(0, 100)}`
              }
            }
          } catch (textError) {
            console.error("Error getting response text:", textError)
          }
        }
        throw new Error(errorMessage)
      }

      let data
      try {
        // First get the raw text
        const responseText = await response.text()
        console.log("Raw response:", responseText.substring(0, 200) + "...")

        // Then parse it as JSON
        data = JSON.parse(responseText)
      } catch (parseError) {
        console.error("Error parsing response:", parseError)
        throw new Error("Failed to parse server response. The server might be experiencing issues.")
      }

      if (!data) {
        throw new Error("No data received from server")
      }

      console.log("Received movie data:", data)

      // Format the date for the input field (YYYY-MM-DD)
      let formattedDate = ""
      if (data.release_date) {
        try {
          const date = new Date(data.release_date)
          formattedDate = date.toISOString().split("T")[0]
        } catch (dateError) {
          console.error("Error formatting date:", dateError)
        }
      }

      // Ensure arrays are properly formatted
      const actors = Array.isArray(data.actors)
        ? data.actors
        : typeof data.actors === "string"
          ? data.actors.split(",").map((a) => a.trim())
          : []

      const genres = Array.isArray(data.genres)
        ? data.genres
        : typeof data.genres === "string"
          ? data.genres.split(",").map((g) => g.trim())
          : []

      const keywords = Array.isArray(data.keywords)
        ? data.keywords
        : typeof data.keywords === "string"
          ? data.keywords.split(",").map((k) => k.trim())
          : []

      // Ensure numeric values are properly formatted
      const vote_average = Number.parseFloat(data.vote_average) || 0
      const positive_affect = Number.parseFloat(data.positive_affect) || 10
      const negative_affect = Number.parseFloat(data.negative_affect) || 10

      setFormData({
        movie_id: Number.parseInt(data.movie_id) || 0,
        movie_title: data.movie_title || "",
        director: data.director || "",
        actors,
        genres,
        keywords,
        overview: data.overview || "",
        release_date: formattedDate,
        original_language: data.original_language || "en",
        vote_average,
        positive_affect,
        negative_affect,
        poster_path: data.poster_path || "",
      })

      // Reset retry count on success
      setRetryCount(0)
    } catch (error) {
      console.error("Error fetching movie:", error)
      const errorMessage = error instanceof Error ? error.message : "An error occurred while loading the movie"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })

      // Auto-retry once if it's the first failure
      if (retryCount === 0) {
        setRetryCount(1)
        setTimeout(() => {
          fetchMovie(true) // Skip cache on retry
        }, 2000)
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (movieId) {
      fetchMovie()
    }
  }, [movieId]) // Removed toast and router from dependencies to avoid unnecessary refetches

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target

    // Handle arrays (comma-separated values)
    if (name === "actors" || name === "genres" || name === "keywords") {
      const arrayValue = value
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item !== "")
      setFormData((prev) => ({ ...prev, [name]: arrayValue }))
      return
    }

    // Handle numeric inputs
    if (name === "vote_average" || name === "positive_affect" || name === "negative_affect") {
      const numValue = Number.parseFloat(value)
      setFormData((prev) => ({ ...prev, [name]: isNaN(numValue) ? (name.includes("affect") ? 10 : 0) : numValue }))
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      // Validate form data
      if (!formData.movie_title) {
        throw new Error("Movie title is required")
      }

      // Prepare data for submission
      const submitData = {
        ...formData,
        // Ensure numeric values are numbers, not strings
        vote_average: Number.parseFloat(formData.vote_average.toString()),
        positive_affect: Number.parseFloat(formData.positive_affect.toString()),
        negative_affect: Number.parseFloat(formData.negative_affect.toString()),
      }

      console.log("Submitting data:", submitData)

      const response = await fetch(`/api/admin/movies/${movieId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
        body: JSON.stringify(submitData),
      })

      console.log(`Submit response status: ${response.status}`)

      if (!response.ok) {
        let errorMessage = `Failed to update movie: ${response.status}`
        try {
          const errorData = await response.json()
          if (errorData && errorData.error) {
            errorMessage = errorData.error
          }
        } catch (parseError) {
          console.error("Error parsing error response:", parseError)
          // Try to get text if JSON parsing fails
          const errorText = await response.text()
          if (errorText) {
            errorMessage = `Server error: ${errorText}`
          }
        }
        throw new Error(errorMessage)
      }

      let result
      try {
        const responseText = await response.text()
        console.log("Raw response:", responseText)
        result = responseText ? JSON.parse(responseText) : { success: true }
      } catch (parseError) {
        console.error("Error parsing response:", parseError)
        // If we can't parse the response but the status was OK, assume success
        result = { success: true }
      }

      console.log("Update result:", result)

      toast({
        title: "Movie updated",
        description: `"${formData.movie_title}" has been updated successfully`,
      })

      // Navigate back to admin page after a short delay
      setTimeout(() => {
        router.push("/admin")
      }, 1500)
    } catch (error) {
      console.error("Error updating movie:", error)
      const errorMessage = error instanceof Error ? error.message : "An error occurred while updating the movie"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRetry = () => {
    setRetryCount(retryCount + 1)
    fetchMovie(true) // Skip cache on manual retry
  }

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container mx-auto px-4 py-20 flex justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
        </div>
      </div>
    )
  }

  if (error && !isLoading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <Card className="bg-black/60 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Error Loading Movie</CardTitle>
              <CardDescription className="text-red-400">{error}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-4">
                <Button onClick={handleRetry} className="bg-primary hover:bg-primary/90 text-white">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
                <Button onClick={() => router.push("/admin")} variant="outline" className="border-gray-700 text-white">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Return to Admin Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center mb-6">
          <Button variant="ghost" className="mr-4 text-gray-400 hover:text-white" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-white">Edit Movie</h1>
        </div>

        <Card className="bg-black/60 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white">Edit Movie Information</CardTitle>
            <CardDescription>Update the details of "{formData.movie_title}"</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="movie_title" className="text-white">
                    Movie Title *
                  </Label>
                  <Input
                    id="movie_title"
                    name="movie_title"
                    value={formData.movie_title}
                    onChange={handleChange}
                    required
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="director" className="text-white">
                    Director
                  </Label>
                  <Input
                    id="director"
                    name="director"
                    value={formData.director || ""}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="actors" className="text-white">
                    Actors
                  </Label>
                  <Input
                    id="actors"
                    name="actors"
                    value={Array.isArray(formData.actors) ? formData.actors.join(", ") : formData.actors}
                    onChange={handleChange}
                    placeholder="Comma separated list of actors"
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="genres" className="text-white">
                    Genres
                  </Label>
                  <Input
                    id="genres"
                    name="genres"
                    value={Array.isArray(formData.genres) ? formData.genres.join(", ") : formData.genres}
                    onChange={handleChange}
                    placeholder="Comma separated list of genres"
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="keywords" className="text-white">
                    Keywords
                  </Label>
                  <Input
                    id="keywords"
                    name="keywords"
                    value={Array.isArray(formData.keywords) ? formData.keywords.join(", ") : formData.keywords}
                    onChange={handleChange}
                    placeholder="Comma separated list of keywords"
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="release_date" className="text-white">
                    Release Date
                  </Label>
                  <Input
                    id="release_date"
                    name="release_date"
                    type="date"
                    value={formData.release_date || ""}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="original_language" className="text-white">
                    Original Language
                  </Label>
                  <Input
                    id="original_language"
                    name="original_language"
                    value={formData.original_language || "en"}
                    onChange={handleChange}
                    placeholder="en"
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vote_average" className="text-white">
                    Vote Average (0-10)
                  </Label>
                  <Input
                    id="vote_average"
                    name="vote_average"
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={formData.vote_average || ""}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="positive_affect" className="text-white">
                    Positive Affect (10-50)
                  </Label>
                  <Input
                    id="positive_affect"
                    name="positive_affect"
                    type="number"
                    min="10"
                    max="50"
                    step="0.1"
                    value={formData.positive_affect || ""}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="negative_affect" className="text-white">
                    Negative Affect (10-50)
                  </Label>
                  <Input
                    id="negative_affect"
                    name="negative_affect"
                    type="number"
                    min="10"
                    max="50"
                    step="0.1"
                    value={formData.negative_affect || ""}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="poster_path" className="text-white">
                    Poster URL
                  </Label>
                  <Input
                    id="poster_path"
                    name="poster_path"
                    value={formData.poster_path || ""}
                    onChange={handleChange}
                    placeholder="https://example.com/poster.jpg"
                    className="bg-gray-900 border-gray-700"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="overview" className="text-white">
                  Overview
                </Label>
                <Textarea
                  id="overview"
                  name="overview"
                  value={formData.overview || ""}
                  onChange={handleChange}
                  rows={5}
                  className="bg-gray-900 border-gray-700 resize-none"
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" className="bg-primary hover:bg-primary/90 text-white" disabled={isSubmitting}>
                  <Save className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Saving Changes..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
