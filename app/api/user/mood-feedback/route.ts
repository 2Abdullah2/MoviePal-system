import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { getUserFromRequest } from "@/lib/auth-utils"

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const body = await request.json()
    const { movieId, positiveAffect, negativeAffect } = body

    if (!movieId || positiveAffect === undefined || negativeAffect === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate affect values
    if (positiveAffect < 0 || positiveAffect > 10 || negativeAffect < 0 || negativeAffect > 10) {
      return NextResponse.json({ error: "Affect values must be between 0 and 10" }, { status: 400 })
    }

    const supabase = createClient()

    // Check if movie exists
    const { data: movieExists, error: movieError } = await supabase
      .from("movies")
      .select("movie_id")
      .eq("movie_id", movieId)
      .single()

    if (movieError || !movieExists) {
      return NextResponse.json({ error: "Movie not found" }, { status: 404 })
    }

    // Check if user has already submitted feedback for this movie
    const { data: existingFeedback, error: feedbackError } = await supabase
      .from("mood_feedback")
      .select("feedback_id")
      .eq("user_id", user.id)
      .eq("movie_id", movieId)
      .single()

    if (existingFeedback) {
      // Update existing feedback
      const { error: updateError } = await supabase
        .from("mood_feedback")
        .update({
          positive_affect: positiveAffect,
          negative_affect: negativeAffect,
          feedback_date: new Date().toISOString(),
          status: "pending", // Reset to pending if updated
        })
        .eq("feedback_id", existingFeedback.feedback_id)

      if (updateError) {
        console.error("Error updating mood feedback:", updateError)
        return NextResponse.json({ error: "Failed to update mood feedback" }, { status: 500 })
      }

      return NextResponse.json({
        message: "Mood feedback updated successfully",
        feedbackId: existingFeedback.feedback_id,
      })
    } else {
      // Insert new feedback
      const { data: newFeedback, error: insertError } = await supabase
        .from("mood_feedback")
        .insert({
          user_id: user.id,
          movie_id: movieId,
          positive_affect: positiveAffect,
          negative_affect: negativeAffect,
          status: "pending",
        })
        .select("feedback_id")
        .single()

      if (insertError) {
        console.error("Error inserting mood feedback:", insertError)
        return NextResponse.json({ error: "Failed to submit mood feedback" }, { status: 500 })
      }

      return NextResponse.json({
        message: "Mood feedback submitted successfully",
        feedbackId: newFeedback.feedback_id,
      })
    }
  } catch (error) {
    console.error("Error in mood feedback API:", error)
    return NextResponse.json({ error: "Failed to process mood feedback" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const url = new URL(request.url)
    const movieId = url.searchParams.get("movieId")

    const supabase = createClient()
    let query = supabase.from("mood_feedback").select("*").eq("user_id", user.id)

    if (movieId) {
      query = query.eq("movie_id", movieId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching user mood feedback:", error)
      return NextResponse.json({ error: "Failed to fetch mood feedback" }, { status: 500 })
    }

    return NextResponse.json({ feedback: data })
  } catch (error) {
    console.error("Error in get mood feedback API:", error)
    return NextResponse.json({ error: "Failed to fetch mood feedback" }, { status: 500 })
  }
}
