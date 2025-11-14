import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Improve error handling and logging in the GET function
export async function GET(request: Request) {
  try {
    console.log("Admin movies API route called")
    const url = new URL(request.url)
    const page = Number.parseInt(url.searchParams.get("page") || "1")
    const limit = Number.parseInt(url.searchParams.get("limit") || "20")
    const searchTerm = url.searchParams.get("search") || ""

    console.log(`Query params: page=${page}, limit=${limit}, search=${searchTerm}`)

    // Create a Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Missing Supabase environment variables")
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)
    const offset = (page - 1) * limit

    // First, get the total count with the search filter
    let countQuery = supabase.from("movies").select("movie_id", { count: "exact" })

    if (searchTerm) {
      countQuery = countQuery.ilike("movie_title", `%${searchTerm}%`)
    }

    const { count, error: countError } = await countQuery

    if (countError) {
      console.error("Error getting count:", countError)
      throw new Error(`Failed to get movie count: ${countError.message}`)
    }

    // Now fetch the movies with director information
    const { data: moviesData, error: moviesError } = await supabase
      .from("movies")
      .select(`
        movie_id, 
        movie_title,
        release_date, 
        vote_average, 
        poster_path
      `)
      .order("movie_title", { ascending: true })
      .ilike(searchTerm ? "movie_title" : "", searchTerm ? `%${searchTerm}%` : "%%")
      .range(offset, offset + limit - 1)

    if (moviesError) {
      console.error("Error fetching movies:", moviesError)
      throw new Error(`Failed to fetch movies: ${moviesError.message}`)
    }

    // For each movie, get the director
    const moviesWithDirectors = await Promise.all(
      (moviesData || []).map(async (movie) => {
        // Get director for this movie
        const { data: directorData } = await supabase
          .from("movie_directors")
          .select(`
            directors!inner(
              director_name
            )
          `)
          .eq("movie_id", movie.movie_id)
          .limit(1)
          .single()

        return {
          ...movie,
          director: directorData?.directors?.director_name || "Unknown",
        }
      }),
    )

    console.log(`Found ${moviesWithDirectors.length} movies, total count: ${count || 0}`)

    // Return empty array instead of null if no movies found
    return NextResponse.json({
      movies: moviesWithDirectors || [],
      page,
      totalPages: Math.ceil((count || 0) / limit),
      totalCount: count || 0,
    })
  } catch (error) {
    console.error("Error in admin/movies API route:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch movies",
        details: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}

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

    // Set default values for missing fields
    const movie = {
      movie_title: movieData.movie_title,
      overview: movieData.overview || "",
      director: movieData.director || "",
      actors: movieData.actors || "",
      genres: movieData.genres || "",
      keywords: movieData.keywords || "",
      release_date: movieData.release_date || null,
      original_language: movieData.original_language || "en",
      vote_average: Number.parseFloat(movieData.vote_average) || 0,
      vote_count: Number.parseInt(movieData.vote_count) || 0,
      popularity: Number.parseFloat(movieData.popularity) || 0,
      positive_affect: Number.parseFloat(movieData.positive_affect) || 10,
      negative_affect: Number.parseFloat(movieData.negative_affect) || 10,
      poster_path: movieData.poster_path || "",
    }

    // Call the import_movie function using RPC
    const { data, error } = await supabase.rpc("import_movie", {
      p_movie_title: movie.movie_title,
      p_actors: movie.actors,
      p_director: movie.director,
      p_genres: movie.genres,
      p_keywords: movie.keywords,
      p_overview: movie.overview,
      p_positive_affect: movie.positive_affect,
      p_negative_affect: movie.negative_affect,
      p_original_language: movie.original_language,
      p_popularity: movie.popularity,
      p_poster_path: movie.poster_path,
      p_release_date: movie.release_date,
      p_vote_average: movie.vote_average,
      p_vote_count: movie.vote_count,
    })

    if (error) {
      console.error("Error adding movie:", error)
      return NextResponse.json({ error: `Database error: ${error.message}` }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Movie "${movie.movie_title}" added successfully`,
      movieId: data,
    })
  } catch (error) {
    console.error("Error in POST admin/movies API route:", error)
    return NextResponse.json(
      { error: "Failed to add movie", details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
