import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a direct Supabase client without relying on cookies or headers
function getDirectSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
  })
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const limit = Number.parseInt(url.searchParams.get("limit") || "20")
    const offset = Number.parseInt(url.searchParams.get("offset") || "0")
    const sort = url.searchParams.get("sort") || "popularity"

    // Use direct Supabase client
    const supabase = getDirectSupabaseClient()

    if (!supabase) {
      console.error("Failed to initialize Supabase client")
      return NextResponse.json({ error: "Database connection error" }, { status: 500 })
    }

    let query = supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, release_date, vote_average, popularity", { count: "exact" })

    // Apply sorting
    switch (sort) {
      case "rating":
        query = query.order("vote_average", { ascending: false })
        break
      case "newest":
        query = query.order("release_date", { ascending: false })
        break
      case "popularity.desc":
      case "popularity":
      default:
        query = query.order("popularity", { ascending: false })
        break
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      console.error("Error fetching movies:", error)
      return NextResponse.json({ error: "Failed to fetch movies", details: error.message }, { status: 500 })
    }

    if (!data || data.length === 0) {
      console.log("No movies found")
      return NextResponse.json({
        movies: [],
        totalCount: 0,
        limit,
        offset,
      })
    }

    // Format the response
    const movies = data.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
    }))

    // Log the response for debugging
    console.log(`Returning ${movies.length} movies from API`)

    return NextResponse.json({
      movies,
      totalCount: count || 0,
      limit,
      offset,
    })
  } catch (error) {
    console.error("Error in movies API:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch movies",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
