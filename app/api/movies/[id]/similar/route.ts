import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const movieId = Number.parseInt(params.id)

    if (isNaN(movieId)) {
      return NextResponse.json({ movies: [] }, { status: 400 })
    }

    // Create Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    })

    // Get the movie details first to check if it's Harry Potter
    const { data: movieData } = await supabase.from("movies").select("movie_title").eq("movie_id", movieId).single()

    // Special case for Harry Potter movies
    if (movieData?.movie_title?.toLowerCase().includes("harry potter")) {
      console.log("Harry Potter movie detected in API route")

      const { data: harryPotterMovies } = await supabase
        .from("movies")
        .select("movie_id, movie_title, poster_path, release_date, vote_average")
        .ilike("movie_title", "%harry potter%")
        .neq("movie_id", movieId)
        .order("release_date", { ascending: true })
        .limit(6)

      if (harryPotterMovies && harryPotterMovies.length > 0) {
        const results = harryPotterMovies.map((movie) => ({
          id: movie.movie_id,
          title: movie.movie_title,
          posterPath: movie.poster_path,
          releaseDate: movie.release_date,
          voteAverage: movie.vote_average,
        }))

        // Return in the same format as the regular endpoint
        return NextResponse.json({ movies: results })
      }
    }

    // First, get the genres of the current movie
    const { data: genreData, error: genreError } = await supabase
      .from("movie_genres")
      .select("genre_id")
      .eq("movie_id", movieId)

    if (genreError) {
      console.error("Error fetching genres:", genreError)
      // Fall back to popular movies
      return getPopularMovies(supabase, movieId)
    }

    if (!genreData || genreData.length === 0) {
      // No genres found, fall back to popular movies
      return getPopularMovies(supabase, movieId)
    }

    // Get the genre IDs
    const genreIds = genreData.map((g) => g.genre_id)

    // Find movies with the same genres
    const { data: movieGenres, error: movieGenresError } = await supabase
      .from("movie_genres")
      .select(`
        movie_id
      `)
      .in("genre_id", genreIds)
      .neq("movie_id", movieId)
      .limit(100)

    if (movieGenresError || !movieGenres || movieGenres.length === 0) {
      console.error("Error fetching movies by genre:", movieGenresError)
      // Fall back to popular movies
      return getPopularMovies(supabase, movieId)
    }

    // Count occurrences of each movie ID to find movies with the most genre matches
    const movieCounts = new Map<number, number>()
    for (const item of movieGenres) {
      const count = movieCounts.get(item.movie_id) || 0
      movieCounts.set(item.movie_id, count + 1)
    }

    // Sort by number of matching genres (descending)
    const sortedMovieIds = [...movieCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map((entry) => entry[0])
      .slice(0, 20)

    if (sortedMovieIds.length === 0) {
      // No matches found, fall back to popular movies
      return getPopularMovies(supabase, movieId)
    }

    // Get the movie details
    const { data: movies, error: moviesError } = await supabase
      .from("movies")
      .select(`
        movie_id,
        movie_title,
        poster_path,
        release_date,
        vote_average
      `)
      .in("movie_id", sortedMovieIds)
      .limit(20)

    if (moviesError || !movies || movies.length === 0) {
      console.error("Error fetching movie details:", moviesError)
      // Fall back to popular movies
      return getPopularMovies(supabase, movieId)
    }

    // Format the response
    const formattedMovies = movies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
    }))

    return NextResponse.json({ movies: formattedMovies })
  } catch (error) {
    console.error("Error in similar movies API:", error)
    // Return an empty array instead of an error
    return NextResponse.json({ movies: [] }, { status: 200 })
  }
}

// Helper function to get popular movies as a fallback
async function getPopularMovies(supabase: any, excludeId: number) {
  try {
    const { data: movies, error } = await supabase
      .from("movies")
      .select(`
        movie_id,
        movie_title,
        poster_path,
        release_date,
        vote_average
      `)
      .neq("movie_id", excludeId)
      .order("popularity", { ascending: false })
      .limit(20)

    if (error || !movies) {
      console.error("Error fetching popular movies:", error)
      return NextResponse.json({ movies: [] }, { status: 200 })
    }

    // Format the response
    const formattedMovies = movies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
    }))

    return NextResponse.json({ movies: formattedMovies })
  } catch (error) {
    console.error("Error fetching popular movies:", error)
    return NextResponse.json({ movies: [] }, { status: 200 })
  }
}
