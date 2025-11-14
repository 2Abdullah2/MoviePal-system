import { NextResponse } from "next/server"
import { getDirectSupabaseClient } from "@/lib/supabase-direct"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const movieId = Number.parseInt(params.id)

  if (isNaN(movieId)) {
    return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 })
  }

  try {
    const supabase = getDirectSupabaseClient()

    // Get the movie details
    const { data: movie, error: movieError } = await supabase
      .from("movies")
      .select(`
        movie_id,
        movie_title,
        overview,
        poster_path,
        release_date,
        original_language,
        popularity,
        vote_average,
        vote_count,
        positive_affect,
        negative_affect
      `)
      .eq("movie_id", movieId)
      .single()

    if (movieError) {
      console.error("Database error:", movieError)
      return NextResponse.json({ error: "Failed to fetch movie" }, { status: 500 })
    }

    if (!movie) {
      return NextResponse.json({ error: "Movie not found" }, { status: 404 })
    }

    // Get the genres
    const { data: genreData, error: genreError } = await supabase
      .from("movie_genres")
      .select(`
        genres (
          genre_name
        )
      `)
      .eq("movie_id", movieId)

    if (genreError) {
      console.error("Error fetching genres:", genreError)
    }

    // Get the director
    const { data: directorData, error: directorError } = await supabase
      .from("movie_directors")
      .select(`
        directors (
          director_name
        )
      `)
      .eq("movie_id", movieId)

    if (directorError) {
      console.error("Error fetching director:", directorError)
    }

    // Get the actors
    const { data: actorData, error: actorError } = await supabase
      .from("movie_actors")
      .select(`
        actors (
          actor_name
        )
      `)
      .eq("movie_id", movieId)
      .limit(10)

    if (actorError) {
      console.error("Error fetching actors:", actorError)
    }

    // Format the data
    const genres = genreData?.map((g) => g.genres.genre_name) || []
    const director = directorData?.[0]?.directors.director_name || ""
    const actors = actorData?.map((a) => a.actors.actor_name) || []

    return NextResponse.json({
      id: movie.movie_id,
      title: movie.movie_title,
      overview: movie.overview,
      posterPath: movie.poster_path,
      backdropPath: movie.poster_path, // Use poster_path as backdropPath since backdrop_path doesn't exist
      releaseDate: movie.release_date,
      originalLanguage: movie.original_language,
      voteAverage: movie.vote_average,
      voteCount: movie.vote_count,
      positiveAffect: movie.positive_affect,
      negativeAffect: movie.negative_affect,
      genres,
      director,
      actors,
    })
  } catch (error) {
    console.error("Error fetching movie:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
