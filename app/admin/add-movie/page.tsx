"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { ArrowLeft, Save, Info } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function AddMoviePage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    movie_title: "",
    director: "",
    actors: "",
    genres: "",
    keywords: "",
    overview: "",
    release_date: "",
    original_language: "en",
    vote_average: "7.0",
    positive_affect: "25.0",
    negative_affect: "25.0",
    poster_path: "",
    popularity: "0",
    vote_count: "0",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      // Use the direct insert endpoint instead of the RPC function
      const response = await fetch("/api/admin/movies/direct-insert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.details || `Failed with status: ${response.status}`)
      }

      toast({
        title: "Movie added",
        description: `The movie "${formData.movie_title}" has been added successfully with ID: ${data.movieId}`,
      })

      router.push("/admin")
    } catch (error) {
      console.error("Error adding movie:", error)
      setError(error instanceof Error ? error.message : "An error occurred while adding the movie")
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "An error occurred while adding the movie",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center mb-6">
          <Button variant="ghost" className="mr-4 text-gray-400 hover:text-white" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-white">Add New Movie</h1>
        </div>

        <Alert className="mb-6 bg-blue-900/30 border-blue-700 text-blue-100">
          <Info className="h-4 w-4" />
          <AlertDescription></AlertDescription>
        </Alert>

        {error && (
          <div className="mb-6 p-4 bg-red-900/50 border border-red-700 rounded-md text-white">
            <p className="font-bold">Error:</p>
            <p>{error}</p>
          </div>
        )}

        <Card className="bg-black/60 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white">Movie Information</CardTitle>
            <CardDescription>Enter the details of the movie you want to add.</CardDescription>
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
                    maxLength={255}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="director" className="text-white">
                    Director *
                  </Label>
                  <Input
                    id="director"
                    name="director"
                    value={formData.director}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                    required
                    maxLength={100}
                    placeholder="e.g. Christopher Nolan"
                  />
                  <p className="text-xs text-gray-400">Will be added to directors table</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="actors" className="text-white">
                    Actors *
                  </Label>
                  <Input
                    id="actors"
                    name="actors"
                    value={formData.actors}
                    onChange={handleChange}
                    placeholder="e.g. Tom Hanks, Emma Stone, Brad Pitt"
                    className="bg-gray-900 border-gray-700"
                    required
                    maxLength={1000}
                  />
                  <p className="text-xs text-gray-400">Comma separated list of actors</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="genres" className="text-white">
                    Genres *
                  </Label>
                  <Input
                    id="genres"
                    name="genres"
                    value={formData.genres}
                    onChange={handleChange}
                    placeholder="e.g. Action, Drama, Sci-Fi"
                    className="bg-gray-900 border-gray-700"
                    required
                    maxLength={255}
                  />
                  <p className="text-xs text-gray-400">Comma separated list of genres</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="keywords" className="text-white">
                    Keywords *
                  </Label>
                  <Input
                    id="keywords"
                    name="keywords"
                    value={formData.keywords}
                    onChange={handleChange}
                    placeholder="e.g. space, adventure, dystopian"
                    className="bg-gray-900 border-gray-700"
                    required
                    maxLength={1000}
                  />
                  <p className="text-xs text-gray-400">Comma separated list of keywords</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="release_date" className="text-white">
                    Release Date
                  </Label>
                  <Input
                    id="release_date"
                    name="release_date"
                    type="date"
                    value={formData.release_date}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                  />
                  <p className="text-xs text-gray-400">Format: YYYY-MM-DD</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="original_language" className="text-white">
                    Original Language
                  </Label>
                  <Input
                    id="original_language"
                    name="original_language"
                    value={formData.original_language}
                    onChange={handleChange}
                    placeholder="en"
                    className="bg-gray-900 border-gray-700"
                    required
                    maxLength={10}
                  />
                  <p className="text-xs text-gray-400">ISO 639-1 code (e.g. en, es, fr)</p>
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
                    value={formData.vote_average}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vote_count" className="text-white">
                    Vote Count
                  </Label>
                  <Input
                    id="vote_count"
                    name="vote_count"
                    type="number"
                    min="0"
                    value={formData.vote_count}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="popularity" className="text-white">
                    Popularity
                  </Label>
                  <Input
                    id="popularity"
                    name="popularity"
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.popularity}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                    required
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
                    value={formData.positive_affect}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                    required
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
                    value={formData.negative_affect}
                    onChange={handleChange}
                    className="bg-gray-900 border-gray-700"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="poster_path" className="text-white">
                    Poster URL
                  </Label>
                  <Input
                    id="poster_path"
                    name="poster_path"
                    value={formData.poster_path}
                    onChange={handleChange}
                    placeholder="https://example.com/poster.jpg"
                    className="bg-gray-900 border-gray-700"
                    maxLength={255}
                  />
                  <p className="text-xs text-gray-400">Full URL to poster image</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="overview" className="text-white">
                  Overview *
                </Label>
                <Textarea
                  id="overview"
                  name="overview"
                  value={formData.overview}
                  onChange={handleChange}
                  rows={5}
                  className="bg-gray-900 border-gray-700 resize-none"
                  required
                  maxLength={2000}
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" className="bg-primary hover:bg-primary/90 text-white" disabled={isSubmitting}>
                  <Save className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Adding Movie..." : "Add Movie"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
