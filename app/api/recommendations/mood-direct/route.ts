import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    let { positiveScore, negativeScore, positiveDetails, negativeDetails, userId } = body

    // Enhanced logging
    console.log("API RECEIVED REQUEST:")
    console.log("Raw body:", body)

    // If userId is provided, try to get the latest mood scores from the database
    if (userId) {
      try {
        // Create Supabase client directly without relying on headers/cookies
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (!supabaseUrl || !supabaseServiceKey) {
          throw new Error("Missing Supabase environment variables")
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey, {
          auth: { persistSession: false },
        })

        // Get the latest mood scores from the database
        const { data: latestMood, error } = await supabase
          .from("user_moods")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(1)
          .single()

        if (!error && latestMood) {
          console.log("Found stored mood for user:", userId)
          console.log("Stored mood:", latestMood)

          // Use the stored mood scores if available
          positiveScore = latestMood.positive_score
          negativeScore = latestMood.negative_score

          // Use stored details if available and not provided in the request
          if (!positiveDetails && latestMood.positive_details) {
            positiveDetails = latestMood.positive_details
          }

          if (!negativeDetails && latestMood.negative_details) {
            negativeDetails = latestMood.negative_details
          }

          console.log("Using stored mood scores:", { positiveScore, negativeScore })
        }
      } catch (error) {
        console.error("Error fetching stored mood:", error)
        // Continue with the scores provided in the request
      }
    }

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

    // First, try to find movies with exact affect values
    const { data: exactMovies, error: exactError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, vote_average, release_date, positive_affect, negative_affect")
      .eq("positive_affect", positiveScore)
      .eq("negative_affect", negativeScore)
      .not("positive_affect", "is", null)
      .not("negative_affect", "is", null)
      .order("popularity", { ascending: false })
      .limit(8)

    if (exactError) {
      console.error("Error fetching movies with exact affect values:", exactError)
    }

    if (exactMovies && exactMovies.length > 0) {
      console.log(`Found ${exactMovies.length} movies with exact affect values`)
      const result = exactMovies.map((movie) => ({
        id: movie.movie_id,
        title: movie.movie_title,
        posterPath: movie.poster_path,
        voteAverage: movie.vote_average,
        releaseDate: movie.release_date,
      }))
      return NextResponse.json({ movies: result })
    }

    // If no exact matches, try to find movies within a proximity range
    const proximityRange = 2

    // Query movies with affect values within the proximity range
    const { data: movies, error } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, vote_average, release_date, positive_affect, negative_affect")
      .gte("positive_affect", positiveScore - proximityRange)
      .lte("positive_affect", positiveScore + proximityRange)
      .gte("negative_affect", negativeScore - proximityRange)
      .lte("negative_affect", negativeScore + proximityRange)
      .not("positive_affect", "is", null)
      .not("negative_affect", "is", null)
      .order("popularity", { ascending: false })
      .limit(200) // Get a larger pool of movies to find better matches

    if (error || !movies || movies.length === 0) {
      console.warn("No movies found within proximity range, falling back to genre recommendations")
      return fallbackToGenreRecommendations(supabase, positiveScore, negativeScore)
    }

    console.log(`Found ${movies.length} movies within proximity range for mood matching`)

    // Calculate mood similarity for each movie
    const moviesWithSimilarity = movies.map((movie) => {
      // Scale movie affect values to match user score scale (10-50)
      const moviePositiveScaled = 10 + (movie.positive_affect || 0) * 8 // 0-5 -> 10-50
      const movieNegativeScaled = 10 + (movie.negative_affect || 0) * 8 // 0-5 -> 10-50

      // Calculate absolute differences
      const positiveDiff = Math.abs(positiveScore - moviePositiveScaled)
      const negativeDiff = Math.abs(negativeScore - movieNegativeScaled)

      // Total difference (lower is better)
      const totalDiff = positiveDiff + negativeDiff

      // Normalize the total difference to a 0-1 scale (0 is perfect match, 1 is worst match)
      const normalizedDiff = totalDiff / 80 // 80 is the maximum possible difference (50 - 10 + 50 - 10)

      // Calculate similarity score (higher is better)
      const similarity = 1 - normalizedDiff

      // Log the values used in the similarity calculation
      console.log(`Calculating similarity for movie ${movie.movie_title}:`)
      console.log(`  User: P=${positiveScore}, N=${negativeScore}`)
      console.log(`  Movie: P=${moviePositiveScaled.toFixed(1)}, N=${movieNegativeScaled.toFixed(1)}`)
      console.log(`  Diff: P=${positiveDiff.toFixed(1)}, N=${negativeDiff.toFixed(1)}, Total=${totalDiff.toFixed(1)}`)
      console.log(`  Similarity: ${similarity.toFixed(2)}`)

      return {
        ...movie,
        similarity,
        moviePositiveScaled,
        movieNegativeScaled,
        positiveDiff,
        negativeDiff,
        totalDiff,
      }
    })

    // Sort by similarity score (highest first)
    const sortedMovies = moviesWithSimilarity.sort((a, b) => b.similarity - a.similarity).slice(0, 8)

    // Log the top matches for debugging
    sortedMovies.forEach((movie, index) => {
      console.log(
        `Match #${index + 1}: "${movie.movie_title}" - User: [P:${positiveScore}, N:${negativeScore}], Movie: [P:${movie.moviePositiveScaled.toFixed(1)}, N:${movie.movieNegativeScaled.toFixed(1)}], Diff: ${movie.totalDiff.toFixed(1)}, Similarity: ${movie.similarity.toFixed(2)}`,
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
        moviePositive: movie.moviePositiveScaled,
        movieNegative: movie.movieNegativeScaled,
        totalDiff: movie.totalDiff,
      },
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
