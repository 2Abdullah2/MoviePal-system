"use client"

import type React from "react"

import { useState } from "react"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { Film, ArrowLeft, Send } from "lucide-react"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { useUser } from "@/contexts/user-context" // Import the user context

export default function RequestMoviePage() {
  const { toast } = useToast()
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { user, isLoading: isUserLoading } = useUser() // Use the user context
  const supabase = createClientComponentClient()

  const [formData, setFormData] = useState({
    movieTitle: "",
    director: "",
    releaseYear: "",
    actors: "",
    description: "",
    additionalInfo: "",
  })

  // No need for separate authentication check - we use the user context

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.movieTitle) {
      toast({
        title: "Error",
        description: "Movie title is required",
        variant: "destructive",
      })
      return
    }

    // Check if user is authenticated using the user context
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to request movies",
        variant: "destructive",
      })
      router.push("/login?returnUrl=/request-movie")
      return
    }

    setIsSubmitting(true)

    try {
      // Insert into movie_requests table using the user ID from context
      const { error } = await supabase.from("movie_requests").insert({
        user_id: user.id,
        movie_title: formData.movieTitle,
        director: formData.director || null,
        release_year: formData.releaseYear || null,
        actors: formData.actors || null,
        description: formData.description || null,
        additional_info: formData.additionalInfo || null,
      })

      if (error) {
        console.error("Error submitting request:", error)
        throw new Error(error.message)
      }

      toast({
        title: "Request submitted",
        description: "Your movie request has been sent to our team",
      })

      // Redirect back to discover page
      setTimeout(() => {
        router.push("/discover")
      }, 1500)
    } catch (error) {
      console.error("Error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit your request. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Show loading state while checking authentication
  if (isUserLoading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container mx-auto px-4 py-8 flex justify-center items-center h-[70vh]">
          <div className="text-center">
            <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading...</p>
          </div>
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
          <h1 className="text-2xl font-bold text-white">Request a Movie</h1>
        </div>

        <Card className="bg-black/60 border-gray-800 max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Film className="h-5 w-5 mr-2 text-primary" />
              Movie Request Form
            </CardTitle>
            <CardDescription>
              Can't find the movie you're looking for? Fill out this form and our team will consider adding it to our
              database.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="movieTitle" className="text-white">
                  Movie Title <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="movieTitle"
                  name="movieTitle"
                  value={formData.movieTitle}
                  onChange={handleChange}
                  placeholder="Enter the movie title"
                  required
                  className="bg-gray-900 border-gray-700"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="director" className="text-white">
                    Director
                  </Label>
                  <Input
                    id="director"
                    name="director"
                    value={formData.director}
                    onChange={handleChange}
                    placeholder="Director's name (if known)"
                    className="bg-gray-900 border-gray-700"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="releaseYear" className="text-white">
                    Release Year
                  </Label>
                  <Input
                    id="releaseYear"
                    name="releaseYear"
                    type="number"
                    value={formData.releaseYear}
                    onChange={handleChange}
                    placeholder="e.g. 2023"
                    min="1900"
                    max="2030"
                    className="bg-gray-900 border-gray-700"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="actors" className="text-white">
                  Main Actors
                </Label>
                <Input
                  id="actors"
                  name="actors"
                  value={formData.actors}
                  onChange={handleChange}
                  placeholder="Main actors separated by commas"
                  className="bg-gray-900 border-gray-700"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-white">
                  Movie Description
                </Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Brief description of the movie (if known)"
                  rows={3}
                  className="bg-gray-900 border-gray-700 resize-none"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="additionalInfo" className="text-white">
                  Additional Information
                </Label>
                <Textarea
                  id="additionalInfo"
                  name="additionalInfo"
                  value={formData.additionalInfo}
                  onChange={handleChange}
                  placeholder="Any other details that might help us find the movie"
                  rows={3}
                  className="bg-gray-900 border-gray-700 resize-none"
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" className="bg-primary hover:bg-primary/90 text-white" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Request
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
