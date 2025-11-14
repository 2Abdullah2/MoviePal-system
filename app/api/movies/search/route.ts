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
    const query = url.searchParams.get("query") || ""
    const genre = url.searchParams.get("genre") || ""
    const year = url.searchParams.get("year") || ""
    const sort = url.searchParams.get("sort") || "popularity"
    const page = Number.parseInt(url.searchParams.get("page") || "1", 10)
    const limit = 20
    const offset = (page - 1) * limit

    // Use direct Supabase client
    const supabase = getDirectSupabaseClient()

    // Start with a base query
    let moviesQuery = supabase.from("movies").select("*", { count: "exact" })

    // Apply search filter if provided
    if (query && query.trim() !== "") {
      moviesQuery = moviesQuery.ilike("movie_title", `%${query}%`)
    }

    // Apply year filter if provided
    if (year && year !== "all") {
      try {
        const yearNum = Number.parseInt(year, 10)
        if (!isNaN(yearNum)) {
          const startDate = `${yearNum}-01-01`
          const endDate = `${yearNum}-12-31`
          moviesQuery = moviesQuery.gte("release_date", startDate).lte("release_date", endDate)
        }
      } catch (error) {
        console.error("Error parsing year:", error)
      }
    }

    // Apply genre filter if provided
    if (genre && genre !== "all") {
      try {
        // Get the genre_id for the requested genre
        const { data: genreData } = await supabase.from("genres").select("genre_id").eq("genre_name", genre).single()

        if (genreData) {
          // Get all movie_ids that have this genre
          const { data: movieGenreData } = await supabase
            .from("movie_genres")
            .select("movie_id")
            .eq("genre_id", genreData.genre_id)

          if (movieGenreData && movieGenreData.length > 0) {
            // Filter movies by these movie_ids
            const movieIds = movieGenreData.map((mg) => mg.movie_id)
            moviesQuery = moviesQuery.in("movie_id", movieIds)
          } else {
            // No movies with this genre
            return NextResponse.json({
              movies: [],
              page,
              totalPages: 0,
              totalResults: 0,
            })
          }
        }
      } catch (error) {
        console.error("Error applying genre filter:", error)
      }
    }

    // Apply sorting
    switch (sort) {
      case "rating":
        moviesQuery = moviesQuery.order("vote_average", { ascending: false })
        break
      case "newest":
        moviesQuery = moviesQuery.order("release_date", { ascending: false })
        break
      case "popularity":
      default:
        moviesQuery = moviesQuery.order("popularity", { ascending: false })
        break
    }

    // Apply pagination
    moviesQuery = moviesQuery.range(offset, offset + limit - 1)

    // Execute the query
    const { data, error, count } = await moviesQuery

    if (error) {
      console.error("Error fetching movies:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Transform data for the frontend
    const movies =
      data?.map((movie) => ({
        id: movie.movie_id,
        title: movie.movie_title || "Untitled",
        posterPath: movie.poster_path || "",
        releaseDate: movie.release_date || "",
        voteAverage: movie.vote_average || 0,
      })) || []

    return NextResponse.json({
      movies,
      page,
      totalPages: Math.ceil((count || 0) / limit),
      totalResults: count || 0,
    })
  } catch (error) {
    console.error("Error in search API:", error)
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
