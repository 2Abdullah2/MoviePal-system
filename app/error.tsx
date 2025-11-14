"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw } from "lucide-react"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log the error with more details
    console.error("Application error:", {
      message: error.message,
      stack: error.stack,
      digest: error.digest,
    })
  }, [error])

  return (
    <div className="min-h-screen bg-black">
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-red-900/30 rounded-full flex items-center justify-center mb-6">
          <AlertTriangle className="h-8 w-8 text-red-500" />
        </div>
        <h2 className="text-3xl font-bold text-white mb-4">Something went wrong!</h2>
        <p className="text-gray-400 max-w-md mb-2">
          We apologize for the inconvenience. An error occurred while processing your request.
        </p>
        <p className="text-gray-500 max-w-md mb-8">Error details: {error.message || "Unknown error"}</p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Button onClick={() => reset()} className="bg-primary hover:bg-primary/90 text-white">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
          <Link href="/">
            <Button variant="outline" className="border-gray-700 text-gray-300">
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
