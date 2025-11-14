import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    // Parse the request body
    const body = await request.json()

    // Log all received data
    console.log("DEBUG MOOD TEST - Full request body:", JSON.stringify(body))

    // Extract and validate scores
    const positiveScore = Number(body.positiveScore)
    const negativeScore = Number(body.negativeScore)

    console.log(`DEBUG MOOD TEST - Received scores: Positive=${positiveScore}, Negative=${negativeScore}`)

    // Return the scores that were received for verification
    return NextResponse.json({
      success: true,
      receivedScores: {
        positiveScore,
        negativeScore,
        positiveType: typeof body.positiveScore,
        negativeType: typeof body.negativeScore,
        parsedPositiveType: typeof positiveScore,
        parsedNegativeType: typeof negativeScore,
      },
      rawData: body,
    })
  } catch (error) {
    console.error("Error in debug mood test API:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        errorDetails: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
