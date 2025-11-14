"use server"

import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function getTopRatedMovies(limit = 10) {
  const supabase = getSupabaseServerClient()

  if (!supabase) {
    console.error("Supabase client not initialized")
    throw new Error("Supabase client not initialized")
  }

  const { data, error } = await supabase
    .from("movies")
    .select(`
      movie_id,
      movie_title,
      poster_path,
      release_date,
      vote_average,
      vote_count
    `)
    .order("vote_average", { ascending: false })
    .limit(limit)

  if (error) {
    console.error("Error fetching top rated movies:", error)
    throw new Error("Failed to fetch top rated movies")
  }

  return data.map((movie) => ({
    id: movie.movie_id,
    title: movie.movie_title,
    posterPath: movie.poster_path,
    releaseDate: movie.release_date,
    voteAverage: movie.vote_average,
    voteCount: movie.vote_count,
  }))
}

export async function getMovieById(id: number) {
  const supabase = getSupabaseServerClient()

  if (!supabase) {
    console.error("Supabase client not initialized")
    throw new Error("Supabase client not initialized")
  }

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
    console.error("Error fetching movie:", movieError)
    throw new Error("Failed to fetch movie")
  }

  // Get the genres
  const { data: genreData, error: genreError } = await supabase
    .from("movie_genres")
    .select(`
      genres (
        genre_name
      )
    `)
    .eq("movie_id", id)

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
    .eq("movie_id", id)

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
    .eq("movie_id", id)

  if (actorError) {
    console.error("Error fetching actors:", actorError)
  }

  // Get the keywords
  const { data: keywordData, error: keywordError } = await supabase
    .from("movie_keywords")
    .select(`
      keywords (
        keyword_name
      )
    `)
    .eq("movie_id", id)

  if (keywordError) {
    console.error("Error fetching keywords:", keywordError)
  }

  // Format the data
  const genres = genreData?.map((g) => g.genres.genre_name) || []
  const director = directorData?.[0]?.directors.director_name || ""
  const actors = actorData?.map((a) => a.actors.actor_name) || []
  const keywords = keywordData?.map((k) => k.keywords.keyword_name) || []

  return {
    id: movie.movie_id,
    title: movie.movie_title,
    overview: movie.overview,
    posterPath: movie.poster_path,
    releaseDate: movie.release_date,
    originalLanguage: movie.original_language,
    voteAverage: movie.vote_average,
    voteCount: movie.vote_count,
    positiveAffect: movie.positive_affect,
    negativeAffect: movie.negative_affect,
    genres,
    director,
    actors,
    keywords,
  }
}

export async function searchMovies(query: string) {
  const supabase = getSupabaseServerClient()

  if (!supabase) {
    console.error("Supabase client not initialized")
    throw new Error("Supabase client not initialized")
  }

  const { data, error } = await supabase
    .from("movies")
    .select(`
      movie_id,
      movie_title,
      poster_path,
      release_date,
      vote_average
    `)
    .ilike("movie_title", `%${query}%`)
    .limit(20)

  if (error) {
    console.error("Error searching movies:", error)
    throw new Error("Failed to search movies")
  }

  return data.map((movie) => ({
    id: movie.movie_id,
    title: movie.movie_title,
    posterPath: movie.poster_path,
    releaseDate: movie.release_date,
    voteAverage: movie.vote_average,
  }))
}

export async function getMoviesByGenre(genre: string) {
  const supabase = getSupabaseServerClient()

  if (!supabase) {
    console.error("Supabase client not initialized")
    throw new Error("Supabase client not initialized")
  }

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
    .eq("genres.genre_name", genre)
    .limit(20)

  if (error) {
    console.error("Error fetching movies by genre:", error)
    throw new Error("Failed to fetch movies by genre")
  }

  return data.map((item) => ({
    id: item.movies.movie_id,
    title: item.movies.movie_title,
    posterPath: item.movies.poster_path,
    releaseDate: item.movies.release_date,
    voteAverage: item.movies.vote_average,
  }))
}

export async function getSimilarMovies(movieId: number, limit = 6) {
  const supabase = getSupabaseServerClient()

  if (!supabase) {
    console.error("Supabase client not initialized")
    throw new Error("Supabase client not initialized")
  }

  // Get the genres of the movie
  const { data: genreData, error: genreError } = await supabase
    .from("movie_genres")
    .select("genre_id")
    .eq("movie_id", movieId)

  if (genreError) {
    console.error("Error fetching movie genres:", genreError)
    throw new Error("Failed to fetch similar movies")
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
    .limit(limit)

  if (error) {
    console.error("Error fetching similar movies:", error)
    throw new Error("Failed to fetch similar movies")
  }

  // Remove duplicates (a movie might match multiple genres)
  const uniqueMovies = Array.from(new Map(data.map((item) => [item.movies.movie_id, item.movies])).values())

  return uniqueMovies.map((movie) => ({
    id: movie.movie_id,
    title: movie.movie_title,
    posterPath: movie.poster_path,
    releaseDate: movie.release_date,
    voteAverage: movie.vote_average,
  }))
}
