import { NextResponse } from "next/server"

export async function GET(request: Request) {
  // Get the URL parameters
  const url = new URL(request.url)
  const positiveScore = Number(url.searchParams.get("positive") || "10")
  const negativeScore = Number(url.searchParams.get("negative") || "10")

  console.log(`TEST MOOD API - Using scores: Positive=${positiveScore}, Negative=${negativeScore}`)

  // Return a simple response with the scores
  return NextResponse.json({
    message: "Test successful",
    scoresUsed: {
      positiveScore,
      negativeScore,
    },
    timestamp: new Date().toISOString(),
  })
}
