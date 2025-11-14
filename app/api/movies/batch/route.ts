import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

export async function GET(request: NextRequest) {
  // Create a Supabase client
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    return NextResponse.json({ error: "Missing Supabase environment variables" }, { status: 500 })
  }

  const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

  // Get query parameters
  const searchParams = request.nextUrl.searchParams
  const startId = Number.parseInt(searchParams.get("startId") || "1")
  const limit = Number.parseInt(searchParams.get("limit") || "20")

  try {
    // Fetch movies by ID range
    const { data: movies, error } = await supabase
      .from("movies")
      .select(`
        movie_id,
        movie_title,
        overview,
        poster_path,
        release_date,
        vote_average,
        vote_count,
        popularity
      `)
      .gte("movie_id", startId)
      .lte("movie_id", startId + limit - 1)
      .order("movie_id", { ascending: true })

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to fetch movies" }, { status: 500 })
    }

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      movies.map(async (movie) => {
        const { data: directorData } = await supabase
          .from("movie_directors")
          .select(`
            directors (
              director_name
            )
          `)
          .eq("movie_id", movie.movie_id)
          .single()

        return {
          ...movie,
          director: directorData?.directors?.director_name || null,
        }
      }),
    )

    return NextResponse.json({
      movies: moviesWithDirectors,
      pagination: {
        startId,
        limit,
        nextStartId: startId + limit,
      },
    })
  } catch (error) {
    console.error("Error fetching movies:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
