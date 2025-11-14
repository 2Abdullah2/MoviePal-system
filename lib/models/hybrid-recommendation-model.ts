import { createClient } from "@supabase/supabase-js"

// Configuration constants
const MIN_INTERACTIONS = 5 // Minimum interactions to be considered an existing user
const COLLABORATIVE_WEIGHT = 0.5 // w1
const CONTENT_BASED_WEIGHT = 0.3 // w2
const MOOD_BASED_WEIGHT = 0.2 // w3
const MAX_RECOMMENDATIONS = 30 // Number of recommendations to return

// Create a direct Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Movie recommendation interface
export interface MovieRecommendation {
  id: number
  title: string
  posterPath: string | null
  releaseDate: string | null
  voteAverage: number | null
  source?: string
  score?: number
}

// User preferences interface for new users
export interface UserPreferences {
  genres?: number[]
  actors?: number[]
  directors?: number[]
}

/**
 * Main function to get hybrid recommendations
 */
export async function getHybridRecommendations(
  userId: string | null,
  userPreferences?: UserPreferences,
): Promise<MovieRecommendation[]> {
  console.log(`Starting hybrid recommendations for user ${userId || "anonymous"}`)
  const startTime = Date.now()

  try {
    // If no user ID, handle as anonymous user
    if (!userId) {
      console.log("No user ID provided, treating as anonymous user")
      return getRecommendationsForNewUser(userPreferences)
    }

    // Step 1: Get user's interaction history
    const [ratings, favorites, watchlist] = await Promise.all([
      supabase.from("ratings").select("movie_id, rating").eq("user_id", userId),
      supabase.from("favorites").select("movie_id").eq("user_id", userId),
      supabase.from("watchlist").select("movie_id").eq("user_id", userId),
    ])

    // Handle potential errors
    if (ratings.error || favorites.error || watchlist.error) {
      console.error("Error fetching user history:", ratings.error || favorites.error || watchlist.error)
      return getRecommendationsForNewUser(userPreferences)
    }

    // Get all movie IDs the user has interacted with
    const ratedMovies = ratings.data || []
    const favoriteMovies = favorites.data || []
    const watchlistMovies = watchlist.data || []

    const interactionCount = ratedMovies.length + favoriteMovies.length + watchlistMovies.length
    console.log(
      `User has ${interactionCount} total interactions (${ratedMovies.length} ratings, ${favoriteMovies.length} favorites, ${watchlistMovies.length} watchlist)`,
    )

    // Step 2: Determine user type
    if (interactionCount < MIN_INTERACTIONS) {
      console.log(`User has fewer than ${MIN_INTERACTIONS} interactions, treating as new user`)
      return getRecommendationsForNewUser(userPreferences)
    }

    // Create a set of all movie IDs to exclude (already seen/rated/favorited/watchlisted)
    const excludeMovieIds = new Set([
      ...ratedMovies.map((r) => r.movie_id),
      ...favoriteMovies.map((f) => f.movie_id),
      ...watchlistMovies.map((w) => w.movie_id),
    ])
    console.log(`Excluding ${excludeMovieIds.size} movies the user has already interacted with`)

    // Step 3: For existing users, get recommendations using all three methods
    const [collaborativeScores, contentBasedScores, moodAdjustments] = await Promise.all([
      getCollaborativeFilteringScores(userId, ratedMovies, favoriteMovies, Array.from(excludeMovieIds)),
      getContentBasedFilteringScores(userId, ratedMovies, favoriteMovies, Array.from(excludeMovieIds)),
      getMoodBasedAdjustments(userId),
    ])

    // Step 4: Calculate final scores and sort
    const finalScores = calculateFinalScores(
      collaborativeScores,
      contentBasedScores,
      moodAdjustments,
      COLLABORATIVE_WEIGHT,
      CONTENT_BASED_WEIGHT,
      MOOD_BASED_WEIGHT,
    )

    // Step 5: Get movie details for the top recommendations
    const topMovieIds = Object.entries(finalScores)
      .sort(([, scoreA], [, scoreB]) => scoreB - scoreA)
      .slice(0, MAX_RECOMMENDATIONS)
      .map(([movieId]) => Number.parseInt(movieId))

    if (topMovieIds.length === 0) {
      console.log("No recommendations generated, falling back to new user recommendations")
      return getRecommendationsForNewUser(userPreferences)
    }

    console.log(`Generated ${topMovieIds.length} recommendations`)

    // Get details for the recommended movies
    const { data: movieDetails, error: movieDetailsError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, release_date, vote_average")
      .in("movie_id", topMovieIds)

    if (movieDetailsError || !movieDetails) {
      console.error("Error fetching movie details:", movieDetailsError)
      return getRecommendationsForNewUser(userPreferences)
    }

    // Format the recommendations with scores
    const recommendations = movieDetails.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
      score: finalScores[movie.movie_id.toString()],
      source: "hybrid",
    }))

    // Sort by score
    recommendations.sort((a, b) => (b.score || 0) - (a.score || 0))

    console.log(`Returning ${recommendations.length} hybrid recommendations`)
    return recommendations
  } catch (error) {
    console.error("Error in hybrid recommendations:", error)
    return getRecommendationsForNewUser(userPreferences)
  } finally {
    const timeTaken = Date.now() - startTime
    console.log(`Hybrid recommendations completed in ${timeTaken}ms`)
  }
}

/**
 * Get collaborative filtering scores
 */
async function getCollaborativeFilteringScores(
  userId: string,
  ratedMovies: any[],
  favoriteMovies: any[],
  excludeMovieIds: number[],
): Promise<Record<string, number>> {
  console.log("Starting collaborative filtering")
  const scores: Record<string, number> = {}

  try {
    // Get all movie IDs the user has interacted with
    const interactedMovieIds = [...ratedMovies.map((r) => r.movie_id), ...favoriteMovies.map((f) => f.movie_id)]

    if (interactedMovieIds.length === 0) {
      console.log("No movies to base collaborative filtering on")
      return scores
    }

    // Find similar users who have interacted with the same movies
    const { data: similarUsers, error: similarUsersError } = await supabase
      .from("favorites")
      .select("user_id")
      .in("movie_id", interactedMovieIds)
      .neq("user_id", userId)
      .limit(50)

    if (similarUsersError || !similarUsers || similarUsers.length === 0) {
      console.log("No similar users found for collaborative filtering")
      return scores
    }

    // Get unique user IDs
    const similarUserIds = [...new Set(similarUsers.map((u) => u.user_id))]
    console.log(`Found ${similarUserIds.length} similar users for collaborative filtering`)

    // Get movies that similar users have favorited
    const { data: recommendedMovies, error: recommendedMoviesError } = await supabase
      .from("favorites")
      .select(`
        movie_id,
        user_id
      `)
      .in("user_id", similarUserIds)
      .not("movie_id", "in", `(${excludeMovieIds.join(",")})`)
      .limit(100)

    if (recommendedMoviesError || !recommendedMovies || recommendedMovies.length === 0) {
      console.log("No recommended movies found from similar users")
      return scores
    }

    // Count how many similar users have favorited each movie
    const movieCounts: Record<number, number> = {}
    recommendedMovies.forEach((item) => {
      const movieId = item.movie_id
      movieCounts[movieId] = (movieCounts[movieId] || 0) + 1
    })

    // Calculate scores based on counts (normalize to 0-1 range)
    const maxCount = Math.max(...Object.values(movieCounts))
    for (const [movieId, count] of Object.entries(movieCounts)) {
      scores[movieId] = count / maxCount
    }

    console.log(`Generated collaborative filtering scores for ${Object.keys(scores).length} movies`)
    return scores
  } catch (error) {
    console.error("Error in collaborative filtering:", error)
    return scores
  }
}

/**
 * Get content-based filtering scores
 */
async function getContentBasedFilteringScores(
  userId: string,
  ratedMovies: any[],
  favoriteMovies: any[],
  excludeMovieIds: number[],
): Promise<Record<string, number>> {
  console.log("Starting content-based filtering")
  const scores: Record<string, number> = {}

  try {
    // Get all movie IDs the user has interacted with
    const interactedMovieIds = [...ratedMovies.map((r) => r.movie_id), ...favoriteMovies.map((f) => f.movie_id)]

    if (interactedMovieIds.length === 0) {
      console.log("No movies to base content-based filtering on")
      return scores
    }

    // Get genres of movies the user has interacted with
    const { data: genresData, error: genresError } = await supabase
      .from("movie_genres")
      .select("genre_id, movie_id")
      .in("movie_id", interactedMovieIds)

    if (genresError || !genresData || genresData.length === 0) {
      console.log("No genres found for user's movies")
      return scores
    }

    // Build user profile: count genre occurrences
    const userGenreProfile: Record<number, number> = {}
    genresData.forEach((item) => {
      const genreId = item.genre_id
      userGenreProfile[genreId] = (userGenreProfile[genreId] || 0) + 1
    })

    // Get total count for normalization
    const totalGenreCounts = Object.values(userGenreProfile).reduce((sum, count) => sum + count, 0)

    // Normalize genre weights
    const userGenreWeights: Record<number, number> = {}
    for (const [genreId, count] of Object.entries(userGenreProfile)) {
      userGenreWeights[Number.parseInt(genreId)] = count / totalGenreCounts
    }

    // Get genres for all movies
    const { data: allMovieGenres, error: allMovieGenresError } = await supabase
      .from("movie_genres")
      .select("genre_id, movie_id")
      .not("movie_id", "in", `(${excludeMovieIds.join(",")})`)

    if (allMovieGenresError || !allMovieGenres || allMovieGenres.length === 0) {
      console.log("No genres found for other movies")
      return scores
    }

    // Group genres by movie
    const movieGenres: Record<number, number[]> = {}
    allMovieGenres.forEach((item) => {
      const movieId = item.movie_id
      const genreId = item.genre_id
      if (!movieGenres[movieId]) {
        movieGenres[movieId] = []
      }
      movieGenres[movieId].push(genreId)
    })

    // Calculate content-based scores
    for (const [movieId, genres] of Object.entries(movieGenres)) {
      let score = 0
      genres.forEach((genreId) => {
        if (userGenreWeights[genreId]) {
          score += userGenreWeights[genreId]
        }
      })
      // Normalize by number of genres
      if (genres.length > 0) {
        score = score / Math.sqrt(genres.length)
      }
      scores[movieId] = score
    }

    console.log(`Generated content-based filtering scores for ${Object.keys(scores).length} movies`)
    return scores
  } catch (error) {
    console.error("Error in content-based filtering:", error)
    return scores
  }
}

/**
 * Get mood-based adjustments
 */
async function getMoodBasedAdjustments(userId: string): Promise<Record<string, number>> {
  console.log("Starting mood-based adjustments")
  const adjustments: Record<string, number> = {}

  try {
    // Get user's latest mood
    const { data: moodData, error: moodError } = await supabase
      .from("user_moods")
      .select("positive_affect, negative_affect")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)

    if (moodError || !moodData || moodData.length === 0) {
      console.log("No mood data found for user")
      return adjustments
    }

    const userMood = moodData[0]
    console.log(`User mood: positive=${userMood.positive_affect}, negative=${userMood.negative_affect}`)

    // Get movie affects
    const { data: movieAffects, error: movieAffectsError } = await supabase
      .from("movie_affects")
      .select("movie_id, positive_affect, negative_affect")

    if (movieAffectsError || !movieAffects || movieAffects.length === 0) {
      console.log("No movie affects data found")
      return adjustments
    }

    // Calculate mood similarity for each movie
    movieAffects.forEach((movie) => {
      // Calculate similarity between user mood and movie affect
      // Using a simple Euclidean distance in 2D space (positive/negative affect)
      const positiveDiff = Math.abs(userMood.positive_affect - movie.positive_affect)
      const negativeDiff = Math.abs(userMood.negative_affect - movie.negative_affect)

      // Convert distance to similarity (1 = identical, 0 = completely different)
      // Using a Gaussian-like function that gives higher scores to closer matches
      const distance = Math.sqrt(positiveDiff * positiveDiff + negativeDiff * negativeDiff)
      const similarity = Math.exp(-distance * 0.5) // Exponential decay function

      adjustments[movie.movie_id] = similarity
    })

    console.log(`Generated mood-based adjustments for ${Object.keys(adjustments).length} movies`)
    return adjustments
  } catch (error) {
    console.error("Error in mood-based adjustments:", error)
    return adjustments
  }
}

/**
 * Calculate final scores by combining all recommendation methods
 */
function calculateFinalScores(
  collaborativeScores: Record<string, number>,
  contentBasedScores: Record<string, number>,
  moodAdjustments: Record<string, number>,
  w1: number,
  w2: number,
  w3: number,
): Record<string, number> {
  console.log("Calculating final scores")
  const finalScores: Record<string, number> = {}

  // Get all unique movie IDs
  const allMovieIds = new Set([
    ...Object.keys(collaborativeScores),
    ...Object.keys(contentBasedScores),
    ...Object.keys(moodAdjustments),
  ])

  // Calculate weighted scores
  allMovieIds.forEach((movieId) => {
    const cf = collaborativeScores[movieId] || 0
    const cbf = contentBasedScores[movieId] || 0
    const mood = moodAdjustments[movieId] || 0

    finalScores[movieId] = w1 * cf + w2 * cbf + w3 * mood
  })

  console.log(`Calculated final scores for ${Object.keys(finalScores).length} movies`)
  return finalScores
}

/**
 * Get recommendations for new users
 */
async function getRecommendationsForNewUser(userPreferences?: UserPreferences): Promise<MovieRecommendation[]> {
  console.log("Getting recommendations for new user")

  try {
    let query = supabase.from("movies").select("movie_id, movie_title, poster_path, release_date, vote_average")

    // If user provided genre preferences, filter by those
    if (userPreferences?.genres && userPreferences.genres.length > 0) {
      console.log(`Filtering by ${userPreferences.genres.length} preferred genres`)

      // Get movies that match the preferred genres
      const { data: genreMovies, error: genreMoviesError } = await supabase
        .from("movie_genres")
        .select("movie_id")
        .in("genre_id", userPreferences.genres)

      if (!genreMoviesError && genreMovies && genreMovies.length > 0) {
        const movieIds = genreMovies.map((m) => m.movie_id)
        query = query.in("movie_id", movieIds)
      }
    }

    // Order by popularity and rating
    query = query.order("vote_average", { ascending: false }).limit(MAX_RECOMMENDATIONS)

    const { data: movies, error: moviesError } = await query

    if (moviesError || !movies || movies.length === 0) {
      console.error("Error fetching movies for new user:", moviesError)
      return []
    }

    // Format the recommendations
    const recommendations = movies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
      source: "popular",
    }))

    console.log(`Returning ${recommendations.length} recommendations for new user`)
    return recommendations
  } catch (error) {
    console.error("Error getting recommendations for new user:", error)
    return []
  }
}
