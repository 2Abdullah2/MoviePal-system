import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    // Parse the request body
    const body = await request.json()

    // Log all received data
    console.log("DEBUG API - Full request body:", JSON.stringify(body))

    // Extract and validate scores
    const positiveScore = Number(body.positiveScore)
    const negativeScore = Number(body.negativeScore)

    console.log(`DEBUG API - Received scores: Positive=${positiveScore}, Negative=${negativeScore}`)

    if (isNaN(positiveScore) || isNaN(negativeScore)) {
      return NextResponse.json(
        {
          error: "Invalid scores",
          receivedData: body,
          parsedScores: {
            positiveScore: String(positiveScore),
            negativeScore: String(negativeScore),
            isPositiveNaN: isNaN(positiveScore),
            isNegativeNaN: isNaN(negativeScore),
          },
        },
        { status: 400 },
      )
    }

    // Return the scores that were received for verification
    return NextResponse.json({
      success: true,
      receivedScores: {
        positiveScore,
        negativeScore,
      },
      rawData: body,
    })
  } catch (error) {
    console.error("Error in debug API:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        errorDetails: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
