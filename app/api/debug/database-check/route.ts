import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function GET() {
  try {
    // Initialize Supabase client
    const supabase = getSupabaseServerClient()

    // Check database connection
    const { data: connectionTest, error: connectionError } = await supabase.from("movies").select("count(*)").limit(1)

    if (connectionError) {
      return NextResponse.json(
        {
          success: false,
          error: "Database connection failed",
          details: connectionError,
        },
        { status: 500 },
      )
    }

    // Query to check movie affect values
    const { data: affectStats, error: statsError } = await supabase.rpc("get_affect_stats")

    // If the function doesn't exist, do a direct query
    if (statsError) {
      // Direct query to check affect values
      const { data: stats, error: directError } = await supabase
        .from("movies")
        .select("movie_id, movie_title, positive_affect, negative_affect")
        .order("movie_id")
        .limit(20)

      if (directError) {
        return NextResponse.json(
          {
            success: false,
            error: "Failed to query movies",
            details: directError,
          },
          { status: 500 },
        )
      }

      // Count movies with affect values
      const totalMovies = stats.length
      const moviesWithAffects = stats.filter(
        (m) =>
          m.positive_affect !== null && m.negative_affect !== null && m.positive_affect > 0 && m.negative_affect > 0,
      ).length

      return NextResponse.json({
        success: true,
        connection: "OK",
        totalMoviesChecked: totalMovies,
        moviesWithAffects: moviesWithAffects,
        sampleMovies: stats,
      })
    }

    // Get a sample of movies with their affect values
    const { data: sampleMovies, error: sampleError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, positive_affect, negative_affect")
      .order("movie_id")
      .limit(10)

    if (sampleError) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch sample movies",
          details: sampleError,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      connection: "OK",
      stats: affectStats,
      sampleMovies: sampleMovies,
    })
  } catch (error) {
    console.error("Error in database check API:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Error checking database",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
