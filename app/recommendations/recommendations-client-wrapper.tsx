"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { RefreshCw, AlertCircle } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import RecommendationsContent from "./recommendations-content"
import { useRouter } from "next/navigation"

export function RecommendationsClientWrapper() {
  const [hasError, setHasError] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const { user, isLoading } = useUser()
  const router = useRouter()
  const supabase = createClientComponentClient()

  useEffect(() => {
    const fetchUserId = async () => {
      try {
        // First try to get user from context
        if (user) {
          console.log("Using user from context:", user.id)
          setUserId(user.id)
          return
        }

        // If not available, try to get from session
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (session?.user) {
          console.log("Using user from session:", session.user.id)
          setUserId(session.user.id)
        } else {
          console.log("No authenticated user found")
          setHasError(true)
          // Redirect to login after a short delay
          setTimeout(() => {
            router.push("/login?redirect=/recommendations")
          }, 2000)
        }
      } catch (error) {
        console.error("Error fetching user ID:", error)
        setHasError(true)
      }
    }

    if (!isLoading) {
      fetchUserId()
    }
  }, [user, isLoading, supabase, router])

  const handleRetry = () => {
    setHasError(false)
    // Force refresh the page
    router.refresh()
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-20 flex flex-col items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-[#9D1217] border-t-transparent rounded-full mb-4"></div>
        <p className="text-gray-400">Loading your personalized recommendations...</p>
      </div>
    )
  }

  if (hasError) {
    return (
      <div className="container mx-auto px-4 py-20 flex flex-col items-center justify-center">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-medium text-white mb-2">Failed to Load Recommendations</h2>
        <p className="text-gray-400 mb-6">There was an error loading your recommendations. Please try again.</p>
        <Button onClick={handleRetry}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      </div>
    )
  }

  if (!userId) {
    return (
      <div className="container mx-auto px-4 py-20 flex flex-col items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-[#9D1217] border-t-transparent rounded-full mb-4"></div>
        <p className="text-gray-400">Checking authentication...</p>
      </div>
    )
  }

  return <RecommendationsContent userId={userId} />
}
