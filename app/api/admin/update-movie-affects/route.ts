import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function POST() {
  try {
    const supabase = getSupabaseServerClient()

    // Get all movies
    const { data: movies, error: moviesError } = await supabase.from("movies").select("movie_id")

    if (moviesError) {
      console.error("Error fetching movies:", moviesError)
      return NextResponse.json({ error: "Failed to fetch movies" }, { status: 500 })
    }

    if (!movies || movies.length === 0) {
      return NextResponse.json({ error: "No movies found" }, { status: 404 })
    }

    console.log(`Found ${movies.length} movies to update`)

    // Update each movie with random affect values
    const updates = []
    for (const movie of movies) {
      // Generate random affect values between 1-5
      const positiveAffect = 1 + Math.random() * 4
      const negativeAffect = 1 + Math.random() * 4

      const { error: updateError } = await supabase
        .from("movies")
        .update({
          positive_affect: positiveAffect,
          negative_affect: negativeAffect,
        })
        .eq("movie_id", movie.movie_id)

      if (updateError) {
        console.error(`Error updating movie ${movie.movie_id}:`, updateError)
        updates.push({ id: movie.movie_id, success: false, error: updateError.message })
      } else {
        updates.push({ id: movie.movie_id, success: true })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Updated affect values for ${updates.filter((u) => u.success).length} movies`,
      updates,
    })
  } catch (error) {
    console.error("Error updating movie affects:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
