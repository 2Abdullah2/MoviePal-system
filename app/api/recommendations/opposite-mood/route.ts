import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { positiveScore, negativeScore, userId } = body

    // Log the received scores
    console.log("API RECEIVED OPPOSITE MOOD REQUEST:")
    console.log(`Original scores - Positive: ${positiveScore}, Negative: ${negativeScore}`)

    // Calculate opposite scores (invert the scale: 10-50 -> 50-10)
    const oppositePositive = 60 - positiveScore // 10->50, 50->10
    const oppositeNegative = 60 - negativeScore // 10->50, 50->10

    console.log(`Calculated opposite scores - Positive: ${oppositePositive}, Negative: ${oppositeNegative}`)

    // Validate that we received numeric scores
    if (typeof positiveScore !== "number" || typeof negativeScore !== "number") {
      console.error(`Invalid score types received: positive=${typeof positiveScore}, negative=${typeof negativeScore}`)
      return NextResponse.json({ error: "Invalid score format" }, { status: 400 })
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
      return fallbackToGenreRecommendations(supabase, oppositePositive, oppositeNegative)
    }

    console.log(`Found ${movies.length} movies with affect values for opposite mood matching`)

    // Calculate mood similarity for each movie using the opposite scores
    const moviesWithSimilarity = movies.map((movie) => {
      // Calculate absolute differences WITHOUT scaling
      const positiveDiff = Math.abs(oppositePositive - (movie.positive_affect || 0))
      const negativeDiff = Math.abs(oppositeNegative - (movie.negative_affect || 0))

      // Total difference (lower is better)
      const totalDiff = positiveDiff + negativeDiff

      // Log the values used in the similarity calculation for a few movies
      if (Math.random() < 0.05) {
        // Log ~5% of movies for debugging
        console.log(`Calculating opposite similarity for movie ${movie.movie_title}:`)
        console.log(`oppositePositive: ${oppositePositive}, movie.positive_affect: ${movie.positive_affect}`)
        console.log(`oppositeNegative: ${oppositeNegative}, movie.negative_affect: ${movie.negative_affect}`)
        console.log(`positiveDiff: ${positiveDiff}, negativeDiff: ${negativeDiff}, totalDiff: ${totalDiff}`)
      }

      return {
        ...movie,
        similarity: 1 - totalDiff / 100, // Normalize to 0-1 scale
        positiveDiff,
        negativeDiff,
        totalDiff,
        // Include the original and opposite scores for debugging
        originalScores: { positive: positiveScore, negative: negativeScore },
        oppositeScores: { positive: oppositePositive, negative: oppositeNegative },
      }
    })

    // Sort by total difference (lowest first)
    const sortedMovies = moviesWithSimilarity.sort((a, b) => a.totalDiff - b.totalDiff).slice(0, 8) // Take top 8 nearest matches

    // Log the top matches for debugging
    sortedMovies.forEach((movie, index) => {
      console.log(
        `Opposite Match #${index + 1}: "${movie.movie_title}" - Original: [P:${positiveScore}, N:${negativeScore}], Opposite: [P:${oppositePositive}, N:${oppositeNegative}], Movie: [P:${movie.positive_affect?.toFixed(1)}, N:${movie.negative_affect?.toFixed(1)}], Diff: ${movie.totalDiff.toFixed(1)}`,
      )
    })

    // Format the response
    const result = sortedMovies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      voteAverage: movie.vote_average,
      releaseDate: movie.release_date,
      matchDetails: {
        moviePositive: movie.positive_affect,
        movieNegative: movie.negative_affect,
        totalDiff: movie.totalDiff,
        originalScores: movie.originalScores,
        oppositeScores: movie.oppositeScores,
      },
    }))

    return NextResponse.json({
      movies: result,
      debug: {
        originalScores: { positive: positiveScore, negative: negativeScore },
        oppositeScores: { positive: oppositePositive, negative: oppositeNegative },
      },
    })
  } catch (error) {
    console.error("Error processing opposite mood recommendations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Fallback function for genre-based recommendations
async function fallbackToGenreRecommendations(supabase: any, positiveScore: number, negativeScore: number) {
  console.log("Falling back to genre-based recommendations for opposite mood")

  // Calculate mood ratio for genre selection
  const moodRatio = positiveScore / (positiveScore + negativeScore)

  // For opposite mood, we want to invert the genre selection logic
  let genreIds: number[] = []

  if (moodRatio < 0.3) {
    // Low positive ratio (opposite would be high positive) - comedy, adventure, family, animation
    genreIds = [35, 12, 10751, 16]
  } else if (moodRatio < 0.5) {
    // Moderately low positive - action, fantasy, sci-fi
    genreIds = [28, 14, 878]
  } else if (moodRatio < 0.7) {
    // Neutral mood - drama, romance, documentary
    genreIds = [18, 10749, 99]
  } else {
    // High positive ratio (opposite would be negative mood) - thriller, mystery, horror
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
