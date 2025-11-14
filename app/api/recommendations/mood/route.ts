import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { positiveScore, negativeScore, positiveDetails, negativeDetails } = body

    // Enhanced logging
    console.log("API RECEIVED REQUEST:")
    console.log("Raw body:", body)
    console.log(
      `Received mood scores - Positive: ${positiveScore} (${typeof positiveScore}), Negative: ${negativeScore} (${typeof negativeScore})`,
    )

    if (positiveDetails) {
      console.log("Positive details:", positiveDetails)
      const calculatedPositive = Object.values(positiveDetails).reduce((sum: number, val: any) => sum + Number(val), 0)
      console.log("API calculated positive score:", calculatedPositive)
    }

    if (negativeDetails) {
      console.log("Negative details:", negativeDetails)
      const calculatedNegative = Object.values(negativeDetails).reduce((sum: number, val: any) => sum + Number(val), 0)
      console.log("API calculated negative score:", calculatedNegative)
    }

    // Make sure we're using the exact scores received from the frontend
    console.log(`Using mood scores for matching - Positive: ${positiveScore}, Negative: ${negativeScore}`)

    // Validate that we received numeric scores
    if (typeof positiveScore !== "number" || typeof negativeScore !== "number") {
      console.error(`Invalid score types received: positive=${typeof positiveScore}, negative=${typeof negativeScore}`)
      return NextResponse.json({ error: "Invalid score format" }, { status: 400 })
    }

    // Create Supabase client directly in the API route to avoid import issues
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    })

    // Query movies with affect values
    const { data: movies, error } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, vote_average, release_date, positive_affect, negative_affect")
      .not("positive_affect", "is", null)
      .not("negative_affect", "is", null)
      .order("popularity", { ascending: false })
      .limit(200) // Get a larger pool of movies to find better matches

    if (error || !movies || movies.length === 0) {
      console.error("Error fetching movies with affect values:", error)
      return fallbackToGenreRecommendations(supabase, positiveScore, negativeScore)
    }

    console.log(`Found ${movies.length} movies with affect values for mood matching`)

    // Calculate mood similarity for each movie
    const moviesWithSimilarity = movies.map((movie) => {
      // Log data types
      console.log(
        `Movie: ${movie.movie_title}, positive_affect type: ${typeof movie.positive_affect}, negative_affect type: ${typeof movie.negative_affect}`,
      )

      // Calculate absolute differences WITHOUT scaling
      const positiveDiff = Math.abs(positiveScore - (movie.positive_affect || 0))
      const negativeDiff = Math.abs(negativeScore - (movie.negative_affect || 0))

      // Total difference (lower is better)
      const totalDiff = positiveDiff + negativeDiff

      // Log the values used in the similarity calculation
      console.log(`Calculating similarity for movie ${movie.movie_title}:`)
      console.log(`positiveScore: ${positiveScore}, movie.positive_affect: ${movie.positive_affect}`)
      console.log(`negativeScore: ${negativeScore}, movie.negative_affect: ${movie.negative_affect}`)
      console.log(`positiveDiff: ${positiveDiff}, negativeDiff: ${negativeDiff}, totalDiff: ${totalDiff}`)

      return {
        ...movie,
        similarity: 1 - totalDiff / 100, // Normalize to 0-1 scale (max possible difference is 100)
        positiveDiff,
        negativeDiff,
        totalDiff,
      }
    })

    // Sort by total difference (lowest first)
    const sortedMovies = moviesWithSimilarity.sort((a, b) => a.totalDiff - b.totalDiff).slice(0, 8) // Take top 8 nearest matches

    // Log the top matches for debugging
    sortedMovies.forEach((movie, index) => {
      console.log(
        `Match #${index + 1}: "${movie.movie_title}" - User: [P:${positiveScore}, N:${negativeScore}], Movie: [P:${movie.positive_affect?.toFixed(1)}, N:${movie.negative_affect?.toFixed(1)}], Diff: ${movie.totalDiff.toFixed(1)}`,
      )
    })

    // Format the response
    const result = sortedMovies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      voteAverage: movie.vote_average,
      releaseDate: movie.release_date,
    }))

    return NextResponse.json({ movies: result })
  } catch (error) {
    console.error("Error processing mood recommendations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Fallback function for genre-based recommendations
async function fallbackToGenreRecommendations(supabase: any, positiveScore: number, negativeScore: number) {
  console.log("Falling back to genre-based recommendations")

  // Calculate mood ratio for genre selection
  const moodRatio = positiveScore / (positiveScore + negativeScore)

  // Determine genres based on mood
  let genreIds: number[] = []

  if (moodRatio > 0.7) {
    // Very positive mood - comedy, adventure, family, animation
    genreIds = [35, 12, 10751, 16]
  } else if (moodRatio > 0.5) {
    // Moderately positive - action, fantasy, sci-fi
    genreIds = [28, 14, 878]
  } else if (moodRatio > 0.3) {
    // Neutral mood - drama, romance, documentary
    genreIds = [18, 10749, 99]
  } else {
    // Negative mood - thriller, mystery, horror
    genreIds = [53, 9648, 27]
  }

  // Get movies with these genres
  const { data: movieGenres } = await supabase
    .from("movie_genres")
    .select("movie_id")
    .in("genre_id", genreIds)
    .limit(50)

  if (!movieGenres || movieGenres.length === 0) {
    // Fallback to popular movies
    const { data: popularMovies } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, vote_average, release_date")
      .order("popularity", { ascending: false })
      .limit(8)

    return NextResponse.json({
      movies:
        popularMovies?.map((movie: any) => ({
          id: movie.movie_id,
          title: movie.movie_title,
          posterPath: movie.poster_path,
          voteAverage: movie.vote_average,
          releaseDate: movie.release_date,
        })) || [],
    })
  }

  // Get unique movie IDs
  const movieIds = [...new Set(movieGenres.map((mg: any) => mg.movie_id))]

  // Get movie details
  const { data: movies } = await supabase
    .from("movies")
    .select("movie_id, movie_title, poster_path, vote_average, release_date")
    .in("movie_id", movieIds)
    .order("vote_average", { ascending: false })
    .limit(8)

  return NextResponse.json({
    movies:
      movies?.map((movie: any) => ({
        id: movie.movie_id,
        title: movie.movie_title,
        posterPath: movie.poster_path,
        voteAverage: movie.vote_average,
        releaseDate: movie.release_date,
      })) || [],
  })
}
