import { createClient } from "@supabase/supabase-js"

// Create a Supabase client for server-side operations
function getServerSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  })
}

export async function calculateMoodRecommendations(supabase: any, moodScores: any) {
  try {
    const { positiveAffect, negativeAffect } = moodScores

    // Log the exact scores received
    console.log(`PANAS model using scores - Positive: ${positiveAffect}, Negative: ${negativeAffect}`)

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
      return fallbackToGenreRecommendations(supabase, positiveAffect, negativeAffect)
    }

    console.log(`Found ${movies.length} movies with affect values for mood matching`)

    // Calculate mood similarity for each movie
    // Convert movie affect values (0-5 scale) to the same scale as user scores (10-50)
    const moviesWithSimilarity = movies.map((movie) => {
      // Scale movie affect values to match user score scale (10-50)
      const moviePositiveScaled = 10 + (movie.positive_affect || 0) * 8 // 0-5 -> 10-50
      const movieNegativeScaled = 10 + (movie.negative_affect || 0) * 8 // 0-5 -> 10-50

      // Calculate absolute differences
      const positiveDiff = Math.abs(positiveAffect - moviePositiveScaled)
      const negativeDiff = Math.abs(negativeAffect - movieNegativeScaled)

      // Total difference (lower is better)
      const totalDiff = positiveDiff + negativeDiff

      return {
        ...movie,
        moviePositiveScaled,
        movieNegativeScaled,
        totalDiff,
      }
    })

    // Sort by total difference (lowest first)
    const sortedMovies = moviesWithSimilarity.sort((a, b) => a.totalDiff - b.totalDiff).slice(0, 8) // Take top matches

    // Log the top matches for debugging
    sortedMovies.forEach((movie, index) => {
      console.log(
        `Match #${index + 1}: "${movie.movie_title}" - User: [P:${positiveAffect}, N:${negativeAffect}], Movie: [P:${movie.moviePositiveScaled.toFixed(1)}, N:${movie.movieNegativeScaled.toFixed(1)}], Diff: ${movie.totalDiff.toFixed(1)}`,
      )
    })

    // Format the response
    return sortedMovies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      voteAverage: movie.vote_average,
      releaseDate: movie.release_date,
    }))
  } catch (error: any) {
    console.error("Error in PANAS-based recommendations:", error)
    return fallbackToGenreRecommendations(supabase, moodScores?.positiveAffect, moodScores?.negativeAffect)
  }
}

// Fallback function for genre-based recommendations
async function fallbackToGenreRecommendations(supabase: any, positiveAffect: number, negativeAffect: number) {
  console.log("Falling back to genre-based recommendations")

  // Calculate mood parameters
  let genrePreference: string[] = []

  // Determine genre preferences based on mood scores
  if (positiveAffect > 35 && negativeAffect < 25) {
    // Happy mood - comedies, adventures, family films
    genrePreference = ["Comedy", "Adventure", "Family", "Animation"]
  } else if (negativeAffect > 35 && positiveAffect < 25) {
    // Negative mood - thrillers, horror, drama
    genrePreference = ["Thriller", "Horror", "Drama", "Mystery"]
  } else if (positiveAffect > 35 && negativeAffect > 35) {
    // Mixed intense emotions - action, sci-fi, fantasy
    genrePreference = ["Action", "Science Fiction", "Fantasy"]
  } else {
    // Neutral or low intensity - documentaries, romance
    genrePreference = ["Documentary", "Romance", "Music"]
  }

  // Get genre IDs for the preferred genres
  const { data: genreData } = await supabase.from("genres").select("genre_id").in("genre_name", genrePreference)

  if (!genreData || genreData.length === 0) {
    // Fallback if no genres match
    const { data: movies } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, vote_average, release_date")
      .order("vote_average", { ascending: false })
      .limit(8)

    return (
      movies?.map((movie) => ({
        id: movie.movie_id,
        title: movie.movie_title,
        posterPath: movie.poster_path,
        voteAverage: movie.vote_average,
        releaseDate: movie.release_date,
      })) || []
    )
  }

  const genreIds = genreData.map((g) => g.genre_id)

  // Get movies with the preferred genres
  const { data: movieGenres } = await supabase
    .from("movie_genres")
    .select(`
      movies (
        movie_id,
        movie_title,
        poster_path,
        vote_average,
        release_date
      )
    `)
    .in("genre_id", genreIds)
    .order("movie_id", { ascending: false })
    .limit(8 * 2) // Get more than needed to account for duplicates

  if (!movieGenres || movieGenres.length === 0) {
    return []
  }

  // Remove duplicates (a movie might match multiple genres)
  const uniqueMovies = Array.from(
    new Map(movieGenres.map((item) => [item.movies.movie_id, item.movies])).values(),
  ).slice(0, 8)

  // Transform to expected format
  return uniqueMovies.map((movie) => ({
    id: movie.movie_id,
    title: movie.movie_title,
    posterPath: movie.poster_path,
    voteAverage: movie.vote_average,
    releaseDate: movie.release_date,
  }))
}
