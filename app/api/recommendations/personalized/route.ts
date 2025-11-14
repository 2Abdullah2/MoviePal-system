import { NextResponse } from "next/server"
import { getHybridRecommendations } from "@/lib/models/hybrid-recommendation-model"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const startTime = Date.now()
  try {
    console.log("Personalized recommendations API called")

    // Get user ID from headers if available
    const userId = request.headers.get("x-user-id")
    console.log(`User ID from headers: ${userId || "not provided"}`)

    // Parse user preferences from query parameters (for new users)
    const url = new URL(request.url)
    const genreParam = url.searchParams.get("genres")
    const genres = genreParam ? genreParam.split(",").map(Number) : undefined

    const userPreferences = genres ? { genres } : undefined

    // Get recommendations using our hybrid model
    const recommendations = await getHybridRecommendations(userId, userPreferences)

    return NextResponse.json({
      movies: recommendations,
      isAuthenticated: !!userId,
    })
  } catch (error) {
    console.error("Error in personalized recommendations API:", error)

    // Return a graceful error response
    return NextResponse.json(
      {
        error: "Failed to generate recommendations",
        details: String(error),
        movies: [],
      },
      { status: 500 },
    )
  } finally {
    const timeTaken = Date.now() - startTime
    console.log(`Personalized recommendations API completed in ${timeTaken}ms`)
  }
}
