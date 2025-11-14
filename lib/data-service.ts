import { getDirectSupabaseClient } from "@/lib/supabase-direct"

// Function to get movies with pagination and sorting
export async function getMovies(options: {
  sort?: string
  limit?: number
  page?: number
}) {
  const { sort = "popular", limit = 20, page = 1 } = options
  const offset = (page - 1) * limit

  try {
    const supabase = getDirectSupabaseClient()

    let query = supabase.from("movies").select(
      `
      movie_id,
      movie_title,
      poster_path,
      release_date,
      vote_average,
      vote_count,
      popularity
    `,
      { count: "exact" },
    )

    // Apply sorting
    switch (sort) {
      case "rating":
        query = query.order("vote_average", { ascending: false })
        break
      case "newest":
        query = query.order("release_date", { ascending: false })
        break
      case "popular":
      default:
        query = query.order("popularity", { ascending: false })
        break
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    if (!query) {
      throw new Error("Query is not initialized")
    }

    const { data, error, count } = await query

    if (error) {
      throw error
    }

    // Transform data to match the expected format
    const movies = data.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
      voteCount: movie.vote_count,
    }))

    return {
      movies,
      page,
      totalPages: Math.ceil((count || 0) / limit),
      totalResults: count,
    }
  } catch (error) {
    console.error("Error fetching movies:", error)
    throw error
  }
}

// Function to get movie details
export async function getMovieById(id: number) {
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
      .eq("movie_id", id)
      .single()

    if (movieError) {
      throw movieError
    }

    if (!movie) {
      throw new Error("Movie not found")
    }

    // Get the genres
    const { data: genreData } = await supabase
      .from("movie_genres")
      .select(`
        genres (
          genre_name
        )
      `)
      .eq("movie_id", id)

    // Get the director
    const { data: directorData } = await supabase
      .from("movie_directors")
      .select(`
        directors (
          director_name
        )
      `)
      .eq("movie_id", id)

    // Get the actors
    const { data: actorData } = await supabase
      .from("movie_actors")
      .select(`
        actors (
          actor_name
        )
      `)
      .eq("movie_id", id)
      .limit(10)

    // Format the data
    const genres = genreData?.map((g) => g.genres.genre_name) || []
    const director = directorData?.[0]?.directors.director_name || ""
    const actors = actorData?.map((a) => a.actors.actor_name) || []

    return {
      id: movie.movie_id,
      title: movie.movie_title,
      overview: movie.overview,
      posterPath: movie.poster_path,
      backdropPath: movie.poster_path, // Use poster_path as backdropPath
      releaseDate: movie.release_date,
      originalLanguage: movie.original_language,
      voteAverage: movie.vote_average,
      voteCount: movie.vote_count,
      positiveAffect: movie.positive_affect,
      negativeAffect: movie.negative_affect,
      genres,
      director,
      actors,
    }
  } catch (error) {
    console.error("Error fetching movie:", error)
    throw error
  }
}

// Function to get similar movies
export async function getSimilarMovies(movieId: number) {
  try {
    const supabase = getDirectSupabaseClient()

    // Get the genres of the movie
    const { data: genreData, error: genreError } = await supabase
      .from("movie_genres")
      .select("genre_id")
      .eq("movie_id", movieId)

    if (genreError) {
      console.error(`Error fetching genres for movie ${movieId}:`, genreError)
      // Return empty results instead of throwing
      return { movies: [] }
    }

    if (!genreData || genreData.length === 0) {
      console.log(`No genres found for movie ${movieId}, using popular movies instead`)

      // Fallback to popular movies if no genres found
      const { data: popularMovies, error: popularError } = await supabase
        .from("movies")
        .select(`
          movie_id,
          movie_title,
          poster_path,
          release_date,
          vote_average
        `)
        .neq("movie_id", movieId)
        .order("popularity", { ascending: false })
        .limit(6)

      if (popularError) {
        console.error(`Error fetching popular movies as fallback for ${movieId}:`, popularError)
        return { movies: [] }
      }

      // Transform data to match the expected format
      const movies = popularMovies.map((movie) => ({
        id: movie.movie_id,
        title: movie.movie_title,
        posterPath: movie.poster_path,
        releaseDate: movie.release_date,
        voteAverage: movie.vote_average,
      }))

      return { movies }
    }

    const genreIds = genreData.map((g) => g.genre_id)

    // Find movies with similar genres
    const { data, error } = await supabase
      .from("movie_genres")
      .select(`
        movies (
          movie_id,
          movie_title,
          poster_path,
          release_date,
          vote_average
        )
      `)
      .in("genre_id", genreIds)
      .neq("movie_id", movieId)
      .limit(20) // Increased limit to get more candidates

    if (error) {
      console.error(`Error fetching movies with similar genres for ${movieId}:`, error)
      return { movies: [] }
    }

    // Filter out null entries and ensure we have valid movie data
    const validData = data.filter((item) => item.movies && item.movies.movie_id)

    // Remove duplicates (a movie might match multiple genres)
    const uniqueMovies = Array.from(new Map(validData.map((item) => [item.movies.movie_id, item.movies])).values())

    // Transform data to match the expected format
    const movies = uniqueMovies
      .map((movie) => ({
        id: movie.movie_id,
        title: movie.movie_title,
        posterPath: movie.poster_path,
        releaseDate: movie.release_date,
        voteAverage: movie.vote_average,
      }))
      .slice(0, 6)

    return { movies }
  } catch (error) {
    console.error("Error fetching similar movies:", error)
    // Return empty array instead of throwing
    return { movies: [] }
  }
}

// Function to search movies
export async function searchMovies(options: {
  query?: string
  genre?: string
  year?: string
  sort?: string
  limit?: number
  page?: number
}) {
  const { query = "", genre = "", year = "", sort = "popularity", limit = 20, page = 1 } = options

  const offset = (page - 1) * limit

  try {
    const supabase = getDirectSupabaseClient()

    // Start with a base query
    let dbQuery = supabase.from("movies").select(
      `
      movie_id,
      movie_title,
      poster_path,
      release_date,
      vote_average,
      popularity
    `,
      { count: "exact" },
    )

    // Apply search filter if provided
    if (query) {
      dbQuery = dbQuery.ilike("movie_title", `%${query}%`)
    }

    // Apply year filter if provided
    if (year && year !== "all") {
      const yearStart = `${year}-01-01`
      const yearEnd = `${year}-12-31`
      dbQuery = dbQuery.gte("release_date", yearStart).lte("release_date", yearEnd)
    }

    // Apply genre filter if provided
    if (genre && genre !== "all") {
      // This is more complex as it requires a join
      // We'll need to modify this based on your exact schema
      const { data: genreData } = await supabase.from("genres").select("genre_id").eq("genre_name", genre).single()

      if (genreData) {
        const { data: movieIds } = await supabase
          .from("movie_genres")
          .select("movie_id")
          .eq("genre_id", genreData.genre_id)

        if (movieIds && movieIds.length > 0) {
          const ids = movieIds.map((item) => item.movie_id)
          dbQuery = dbQuery.in("movie_id", ids)
        }
      }
    }

    // Apply sorting
    switch (sort) {
      case "rating":
        dbQuery = dbQuery.order("vote_average", { ascending: false })
        break
      case "newest":
        dbQuery = dbQuery.order("release_date", { ascending: false })
        break
      case "popularity":
      default:
        dbQuery = dbQuery.order("popularity", { ascending: false })
        break
    }

    // Apply pagination
    dbQuery = dbQuery.range(offset, offset + limit - 1)

    if (!dbQuery) {
      throw new Error("Query is not initialized")
    }

    // Execute the query
    const { data, error, count } = await dbQuery

    if (error) {
      throw error
    }

    // Transform data to match the expected format
    const movies = data.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
    }))

    return {
      movies,
      page,
      totalPages: Math.ceil((count || 0) / limit),
      totalResults: count,
    }
  } catch (error) {
    console.error("Error searching movies:", error)
    throw error
  }
}

// Function to get all genres
export async function getGenres() {
  try {
    const supabase = getDirectSupabaseClient()

    const { data, error } = await supabase.from("genres").select("genre_id, genre_name").order("genre_name")

    if (error) {
      throw error
    }

    // Transform data to match the expected format
    return data.map((genre) => ({
      id: genre.genre_id,
      name: genre.genre_name,
    }))
  } catch (error) {
    console.error("Error fetching genres:", error)
    throw error
  }
}
