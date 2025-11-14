import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    // Initialize Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient(supabaseUrl, supabaseKey)

    // Query to check if movies have affect values
    const { data: affectStats, error: statsError } = await supabase.rpc("get_affect_stats")

    if (statsError) {
      // If the function doesn't exist, do a direct query
      const { data: movies, error } = await supabase
        .from("movies")
        .select("movie_id, movie_title, positive_affect, negative_affect")
        .order("movie_id")
        .limit(20)

      if (error) {
        throw error
      }

      // Count movies with affect values
      const totalMovies = movies.length
      const moviesWithAffects = movies.filter(
        (m) =>
          m.positive_affect !== null &&
          m.negative_affect !== null &&
          m.positive_affect !== 0 &&
          m.negative_affect !== 0,
      ).length

      return NextResponse.json({
        totalMoviesChecked: totalMovies,
        moviesWithAffects: moviesWithAffects,
        sampleMovies: movies,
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
      sampleMovies: sampleMovies,
    })
  } catch (error) {
    console.error("Error in movie affects debug API:", error)
    return NextResponse.json(
      {
        error: "Error checking movie affects",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
