import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Cache to store recently fetched movies
const movieCache = new Map<number, any>()

// Create a Supabase client specifically for this API route
const supabaseUrl = process.env.SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const getSupabaseAdmin = () => {
  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const movieId = Number(params.id)
    if (isNaN(movieId)) {
      return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 })
    }

    // Check if we have this movie in cache
    if (movieCache.has(movieId)) {
      console.log(`Returning cached movie ${movieId}`)
      return NextResponse.json(movieCache.get(movieId))
    }

    console.log(`Fetching movie ${movieId} from database`)
    const supabase = getSupabaseAdmin()

    // Get movie details with related data
    const { data: movie, error } = await supabase
      .from("movies")
      .select(`
     *,
     movie_directors(
       directors(
         director_id,
         director_name
       )
     ),
     movie_actors(
       actors(
         actor_id,
         actor_name
       )
     ),
     movie_genres(
       genres(
         genre_id,
         genre_name
       )
     ),
     movie_keywords(
       keywords(
         keyword_id,
         keyword_name
       )
     )
   `)
      .eq("movie_id", movieId)
      .single()

    if (error) {
      console.error("Error fetching movie:", error)

      // Try a simpler query as fallback
      console.log("Attempting fallback query for basic movie data")
      const { data: basicMovie, error: basicError } = await supabase
        .from("movies")
        .select("*")
        .eq("movie_id", movieId)
        .single()

      if (basicError) {
        console.error("Fallback query also failed:", basicError)
        return NextResponse.json({ error: "Failed to fetch movie" }, { status: 500 })
      }

      // Use basic movie data without relations
      const responseData = {
        ...basicMovie,
        director: "",
        actors: [],
        genres: [],
        keywords: [],
      }

      // Cache the result
      movieCache.set(movieId, responseData)

      return NextResponse.json(responseData)
    }

    if (!movie) {
      return NextResponse.json({ error: "Movie not found" }, { status: 404 })
    }

    // Extract related data
    const director = movie.movie_directors?.[0]?.directors?.director_name || ""
    const actors = movie.movie_actors?.map((a: any) => a.actors?.actor_name || "").filter(Boolean) || []
    const genres = movie.movie_genres?.map((g: any) => g.genres?.genre_name || "").filter(Boolean) || []
    const keywords = movie.movie_keywords?.map((k: any) => k.keywords?.keyword_name || "").filter(Boolean) || []

    // Ensure we're returning valid JSON
    const responseData = {
      ...movie,
      director,
      actors,
      genres,
      keywords,
    }

    // Cache the result
    movieCache.set(movieId, responseData)

    return NextResponse.json(responseData)
  } catch (error) {
    console.error("Error in get movie API:", error)

    // Return a minimal valid JSON response
    return NextResponse.json(
      {
        error: "Internal server error",
        movie_id: Number(params.id),
        movie_title: "Error loading movie",
        overview: "",
        director: "",
        actors: [],
        genres: [],
        keywords: [],
        release_date: null,
        vote_average: 0,
        positive_affect: 10,
        negative_affect: 10,
        poster_path: "",
        original_language: "en",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const movieId = Number(params.id)
    if (isNaN(movieId)) {
      return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 })
    }

    let movieData
    try {
      const requestText = await request.text()
      console.log("Raw request body:", requestText)
      movieData = JSON.parse(requestText)
    } catch (parseError) {
      console.error("Error parsing request body:", parseError)
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
    }

    if (!movieData || !movieData.movie_title) {
      return NextResponse.json({ error: "Movie title is required" }, { status: 400 })
    }

    // Add checks to validate input types and values for vote_average, positive_affect and negative_affect before performing database operation
    if (typeof movieData.vote_average !== "number") {
      return NextResponse.json({ error: "Invalid vote_average" }, { status: 400 })
    }
    if (typeof movieData.positive_affect !== "number") {
      return NextResponse.json({ error: "Invalid positive_affect" }, { status: 400 })
    }
    if (typeof movieData.negative_affect !== "number") {
      return NextResponse.json({ error: "Invalid negative_affect" }, { status: 400 })
    }

    console.log("Processing movie update:", movieData)
    const supabase = getSupabaseAdmin()

    // Ensure numeric values are numbers
    const vote_average = Number.parseFloat(movieData.vote_average) || 0
    const positive_affect = Number.parseFloat(movieData.positive_affect) || 10
    const negative_affect = Number.parseFloat(movieData.negative_affect) || 10

    // Update movie
    const { data: updatedMovie, error } = await supabase
      .from("movies")
      .update({
        movie_title: movieData.movie_title,
        overview: movieData.overview || null,
        poster_path: movieData.poster_path || null,
        release_date: movieData.release_date ? new Date(movieData.release_date).toISOString() : null,
        vote_average,
        original_language: movieData.original_language || "en",
        positive_affect,
        negative_affect,
      })
      .eq("movie_id", movieId)
      .select()

    if (error) {
      console.error("Error updating movie:", error)
      return NextResponse.json({ error: `Failed to update movie: ${error.message}` }, { status: 500 })
    }

    console.log("Movie updated successfully:", updatedMovie)

    // Handle director update if provided
    if (movieData.director) {
      try {
        // First, get current director
        const { data: currentDirectorData } = await supabase
          .from("movie_directors")
          .select("director_id")
          .eq("movie_id", movieId)

        // Delete current director associations
        if (currentDirectorData && currentDirectorData.length > 0) {
          await supabase.from("movie_directors").delete().eq("movie_id", movieId)
        }

        // Check if director exists
        const { data: existingDirector } = await supabase
          .from("directors")
          .select("director_id")
          .eq("director_name", movieData.director)
          .single()

        let directorId
        if (existingDirector) {
          directorId = existingDirector.director_id
        } else {
          // Create new director
          const { data: newDirector, error: directorError } = await supabase
            .from("directors")
            .insert({ director_name: movieData.director })
            .select("director_id")
            .single()

          if (directorError) {
            console.error("Error creating director:", directorError)
          } else {
            directorId = newDirector.director_id
          }
        }

        // Associate director with movie
        if (directorId) {
          await supabase.from("movie_directors").insert({
            movie_id: movieId,
            director_id: directorId,
          })
        }
      } catch (directorError) {
        console.error("Error updating director:", directorError)
        // Continue with the update even if director update fails
      }
    }

    // Clear the cache for this movie
    if (movieCache.has(movieId)) {
      movieCache.delete(movieId)
    }

    return NextResponse.json({ success: true, movie: updatedMovie })
  } catch (error) {
    console.error("Error in update movie API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const movieId = Number(params.id)
    if (isNaN(movieId)) {
      return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()

    // Delete related records first to avoid foreign key constraints
    try {
      // Delete movie_directors
      await supabase.from("movie_directors").delete().eq("movie_id", movieId)

      // Delete movie_actors
      await supabase.from("movie_actors").delete().eq("movie_id", movieId)

      // Delete movie_genres
      await supabase.from("movie_genres").delete().eq("movie_id", movieId)

      // Delete movie_keywords
      await supabase.from("movie_keywords").delete().eq("movie_id", movieId)

      // Delete ratings
      await supabase.from("ratings").delete().eq("movie_id", movieId)

      // Delete favorites
      await supabase.from("favorites").delete().eq("movie_id", movieId)

      // Delete watchlist
      await supabase.from("watchlist").delete().eq("movie_id", movieId)
    } catch (relatedError) {
      console.error("Error deleting related records:", relatedError)
      // Continue with deletion even if some related records fail
    }

    // Delete movie
    const { error } = await supabase.from("movies").delete().eq("movie_id", movieId)

    if (error) {
      console.error("Error deleting movie:", error)
      return NextResponse.json({ error: "Failed to delete movie" }, { status: 500 })
    }

    // Clear the cache for this movie
    if (movieCache.has(movieId)) {
      movieCache.delete(movieId)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in delete movie API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
