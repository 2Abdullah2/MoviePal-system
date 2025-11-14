"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Smile, BookOpen, ThumbsUp, Star } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

export function RecommendationTypes() {
  const { user } = useUser()
  const router = useRouter()
  const { toast } = useToast()

  const handleRatingClick = () => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to rate movies",
      })
      // Redirect to login page
      router.push("/login")
      return
    }
    router.push("/rate-movies")
  }

  return (
    <section className="py-16 bg-gradient-to-b from-black to-gray-900">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-white text-center mb-12">Find Movies Your Way</h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Mood-based Recommendations */}
          <div className="bg-black/40 border border-gray-800 rounded-lg p-6 text-center flex flex-col">
            <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Smile className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">Mood Match</h3>
            <p className="text-gray-400 mb-6 flex-grow">
              Tell us how you're feeling, and we'll recommend movies that match your current mood.
            </p>
            <Link href="/mood">
              <Button className="bg-primary hover:bg-primary/90 text-white w-full">Match My Mood</Button>
            </Link>
          </div>

          {/* Story-based Recommendations */}
          <div className="bg-black/40 border border-gray-800 rounded-lg p-6 text-center flex flex-col">
            <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="h-8 w-8 text-secondary" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">Story Match</h3>
            <p className="text-gray-400 mb-6 flex-grow">
              Describe the type of story you're looking for, and we'll find movies that match your preferences.
            </p>
            <Link href="/story">
              <Button className="bg-secondary hover:bg-secondary/90 text-white w-full">Find My Story</Button>
            </Link>
          </div>

          {/* Rating-based Recommendations */}
          <div className="bg-black/40 border border-gray-800 rounded-lg p-6 text-center flex flex-col">
            <div className="w-16 h-16 bg-yellow-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="h-8 w-8 text-yellow-600" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">Start Rating</h3>
            <p className="text-gray-400 mb-6 flex-grow">
              Rate movies you've watched to help us provide better personalized recommendations.
            </p>
            <Button className="bg-yellow-600 hover:bg-yellow-700 text-white w-full" onClick={handleRatingClick}>
              Start Rating
            </Button>
          </div>

          {/* Discover Recommendations */}
          <div className="bg-black/40 border border-gray-800 rounded-lg p-6 text-center flex flex-col">
            <div className="w-16 h-16 bg-green-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <ThumbsUp className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">Discover Movies</h3>
            <p className="text-gray-400 mb-6 flex-grow">
              Browse our collection of movies and find your next favorite film to watch.
            </p>
            <Link href="/discover">
              <Button className="bg-green-600 hover:bg-green-700 text-white w-full">Discover Movies</Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
