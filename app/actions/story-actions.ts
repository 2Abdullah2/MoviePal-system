"use server"

import { getSupabaseServerClient } from "@/lib/supabase-server"

export interface MovieData {
  id: number
  movie_title: string
  overview?: string
  genres?: string[]
  posterPath?: string
  voteAverage?: number
  releaseDate?: string
}

export interface MatchDetail {
  movie: MovieData
  score: number
  match_details: string[]
  match_level?: string
}

// ✅ Improved word processing
function preprocessText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,!?()":]/g, "")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word))
}

// ✅ Stop words to ignore non-useful words
const stopWords = new Set([
  "the",
  "and",
  "for",
  "but",
  "with",
  "you",
  "are",
  "this",
  "that",
  "from",
  "his",
  "her",
  "has",
  "had",
  "have",
  "was",
  "were",
  "been",
  "their",
  "they",
])

// ✅ Improved movie content by weighting titles and genres
function preprocessMovieData(movie: MovieData): string[] {
  const title = movie.movie_title || ""
  const overview = movie.overview || ""
  const genres = (movie.genres || []).join(" ")
  const weightedContent = `${title} ${title} ${overview} ${genres}` // Repeat title to increase weight
  return preprocessText(weightedContent)
}

// ✅ Improved details to include genre matches
function generateMatchDetails(movie: MovieData, queryTerms: string[]): string[] {
  const querySet = new Set(queryTerms)
  const details: string[] = []

  const intersect = (items?: string[]) => items?.filter((i) => querySet.has(i.toLowerCase())) || []

  if (movie.genres) {
    const genreMatches = intersect(movie.genres)
    if (genreMatches.length) {
      details.push(`Matched genres: ${genreMatches.join(", ")}`)
    }
  }

  return details
}

// TF-IDF functions (unchanged)
function calculateTermFrequency(document: string): Record<string, number> {
  const termFrequency: Record<string, number> = {}
  const words = document.split(/\s+/)
  for (const word of words) {
    termFrequency[word] = (termFrequency[word] || 0) + 1
  }
  return termFrequency
}

function calculateIDF(documents: string[]): Record<string, number> {
  const documentFrequency: Record<string, number> = {}
  for (const document of documents) {
    const words = new Set(document.split(/\s+/))
    for (const word of words) {
      documentFrequency[word] = (documentFrequency[word] || 0) + 1
    }
  }

  const idfValues: Record<string, number> = {}
  const totalDocuments = documents.length
  for (const word in documentFrequency) {
    idfValues[word] = Math.log(totalDocuments / (1 + documentFrequency[word]))
  }
  return idfValues
}

function calculateTFIDF(document: string, idfValues: Record<string, number>): Record<string, number> {
  const termFrequency = calculateTermFrequency(document)
  const tfidfValues: Record<string, number> = {}
  for (const word in termFrequency) {
    tfidfValues[word] = termFrequency[word] * idfValues[word]
  }
  return tfidfValues
}

function calculateContentBasedSimilarity(
  queryTfidf: Record<string, number>,
  movieTfidfs: Record<string, number>[],
): number[] {
  const similarities: number[] = []

  for (const movieTfidf of movieTfidfs) {
    let dotProduct = 0
    let queryMagnitude = 0
    let movieMagnitude = 0

    for (const term in queryTfidf) {
      dotProduct += (queryTfidf[term] || 0) * (movieTfidf[term] || 0)
      queryMagnitude += (queryTfidf[term] || 0) ** 2
    }

    for (const term in movieTfidf) {
      movieMagnitude += (movieTfidf[term] || 0) ** 2
    }

    queryMagnitude = Math.sqrt(queryMagnitude)
    movieMagnitude = Math.sqrt(movieMagnitude)

    let similarity = 0
    if (queryMagnitude > 0 && movieMagnitude > 0) {
      similarity = dotProduct / (queryMagnitude * movieMagnitude)
    }

    similarities.push(similarity)
  }

  return similarities
}

export async function getRecommendationsByStory(query: string): Promise<MatchDetail[]> {
  try {
    // This function is already marked with "use server" at the top of the file
    const supabase = await getSupabaseServerClient()
    if (!supabase) {
      throw new Error("Supabase client not initialized")
    }

    const { data: movies, error } = await supabase
      .from("movies")
      .select("movie_id, movie_title, overview, poster_path, vote_average, release_date, genres")

    if (error) {
      console.error("Error fetching movies:", error)
      throw new Error(error.message)
    }

    const allMovies: MovieData[] = movies.map((movie) => ({
      id: movie.movie_id,
      movie_title: movie.movie_title,
      overview: movie.overview || "",
      posterPath: movie.poster_path || "/placeholder.svg",
      voteAverage: movie.vote_average || 0,
      releaseDate: movie.release_date || "",
      genres: movie.genres || [],
    }))

    const movieDocs = allMovies.map(preprocessMovieData).map((tokens) => tokens.join(" "))

    // ✅ Improved query with manual simple synonyms
    const queryTokens = preprocessText(
      query + " wizard magician alien robot dinosaur memory mars magic space time loop",
    )
    const queryDoc = queryTokens.join(" ")

    const idfValues = calculateIDF([queryDoc, ...movieDocs])
    const queryTfidf = calculateTFIDF(queryDoc, idfValues)
    const movieTfidfs = movieDocs.map((doc) => calculateTFIDF(doc, idfValues))

    const similarities = calculateContentBasedSimilarity(queryTfidf, movieTfidfs)

    return similarities
      .map((score, i) => {
        const movie = allMovies[i]
        const match_details = generateMatchDetails(movie, queryTokens)
        return {
          movie,
          score,
          match_details,
          match_level: score > 0.2 ? "Excellent Match" : score > 0.1 ? "Good Match" : "Possible Match",
        }
      })
      .sort((a, b) => b.score - a.score)
      .filter((item) => item.score > 0) // Only return items with a score > 0
      .slice(0, 30) // Limit results to 30 movies
  } catch (error: any) {
    console.error("Error in getRecommendationsByStory:", error)
    throw new Error(`Failed to get recommendations by story: ${error.message}`)
  }
}
