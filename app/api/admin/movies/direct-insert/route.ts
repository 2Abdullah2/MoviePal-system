import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

export async function POST(request: Request) {
  try {
    // Parse request body
    const movieData = await request.json()

    // Create a Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

    // Validate required fields
    if (!movieData.movie_title) {
      return NextResponse.json({ error: "Movie title is required" }, { status: 400 })
    }

    // Start a transaction by calling the import_movie function
    // This function handles all the relationships between tables
    const { data, error } = await supabase.rpc("import_movie", {
      p_movie_title: movieData.movie_title,
      p_actors: movieData.actors || "",
      p_director: movieData.director || "",
      p_genres: movieData.genres || "",
      p_keywords: movieData.keywords || "",
      p_overview: movieData.overview || "",
      p_positive_affect: Number.parseFloat(movieData.positive_affect) || 10,
      p_negative_affect: Number.parseFloat(movieData.negative_affect) || 10,
      p_original_language: movieData.original_language || "en",
      p_popularity: Number.parseFloat(movieData.popularity) || 0,
      p_poster_path: movieData.poster_path || "",
      p_release_date: movieData.release_date || null,
      p_vote_average: Number.parseFloat(movieData.vote_average) || 0,
      p_vote_count: Number.parseInt(movieData.vote_count) || 0,
    })

    if (error) {
      console.error("Error adding movie:", error)
      return NextResponse.json({ error: `Database error: ${error.message}` }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Movie "${movieData.movie_title}" added successfully`,
      movieId: data,
    })
  } catch (error) {
    console.error("Error in direct-insert API route:", error)
    return NextResponse.json(
      { error: "Failed to add movie", details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
