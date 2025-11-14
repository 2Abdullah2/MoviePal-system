import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function GET() {
  try {
    const supabase = getSupabaseServerClient()

    // Get statistics about movie affect values
    const { data: affectStats, error: statsError } = await supabase.rpc("get_affect_stats")

    if (statsError) {
      console.error("Error getting affect stats:", statsError)

      // Fallback to direct query if the function doesn't exist
      const { data: movies, error: moviesError } = await supabase
        .from("movies")
        .select("movie_id, movie_title, positive_affect, negative_affect")
        .limit(100)

      if (moviesError) {
        throw moviesError
      }

      // Calculate basic stats manually
      const moviesWithAffects = movies.filter(
        (m) =>
          m.positive_affect !== null && m.negative_affect !== null && m.positive_affect > 0 && m.negative_affect > 0,
      )

      const stats = {
        total_movies: movies.length,
        movies_with_affects: moviesWithAffects.length,
        movies_with_zero_affects: movies.length - moviesWithAffects.length,
        avg_positive_affect:
          moviesWithAffects.length > 0
            ? moviesWithAffects.reduce((sum, m) => sum + (m.positive_affect || 0), 0) / moviesWithAffects.length
            : 0,
        avg_negative_affect:
          moviesWithAffects.length > 0
            ? moviesWithAffects.reduce((sum, m) => sum + (m.negative_affect || 0), 0) / moviesWithAffects.length
            : 0,
      }

      // Get a sample of movies with their affect values
      const sampleMovies = moviesWithAffects.slice(0, 10)

      return NextResponse.json({
        stats,
        sampleMovies,
        note: "Used direct query because get_affect_stats function doesn't exist",
      })
    }

    // Get a sample of movies with their affect values
    const { data: sampleMovies, error: sampleError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, positive_affect, negative_affect")
      .not("positive_affect", "is", null)
      .not("negative_affect", "is", null)
      .order("movie_id")
      .limit(10)

    if (sampleError) {
      throw sampleError
    }

    return NextResponse.json({
      stats: affectStats,
      sampleMovies,
    })
  } catch (error) {
    console.error("Error in mood stats API:", error)
    return NextResponse.json(
      {
        error: "Error fetching mood stats",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
