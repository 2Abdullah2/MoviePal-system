import { getSupabaseServerClient } from "@/lib/supabase-server"
import { preprocessText } from "../vector-utils"
import { cache as similarMoviesCache } from "../cache"

// Interface for movie data
interface MovieData {
  id: number
  title: string
  overview: string
  director: string
  actors: string[]
  genres: string[]
  keywords: string[]
  posterPath: string
  releaseDate: string
}

// Interface for weighted feature
interface WeightedFeature {
  term: string
  weight: number
}

// Interface for feature match counts
interface FeatureMatches {
  titleMatch: boolean
  actorMatches: number
  directorMatch: boolean
  genreMatches: number
  keywordMatches: number
  overviewMatches: number
  totalMatches: number
}

// Centralized weights configuration
const WEIGHTS = {
  // Title related weights
  baseTitle: 4.0,
  title: 2.0,
  titleBigram: 3.0,
  titleTrigram: 3.0,

  // Content weights
  actors: 0.5,
  director: 1.0,
  genres: 3.0,
  keywords: 2.0,
  overview: 2.0,
}

// Convert Roman numerals to numbers (for movie sequels like "Rocky II", "Star Wars IV")
function romanToNumber(roman: string): number {
  if (!roman) return 0

  try {
    const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
    let total = 0,
      prev = 0

    for (let i = roman.length - 1; i >= 0; i--) {
      const curr = map[roman[i].toUpperCase()] || 0
      total += curr < prev ? -curr : curr
      prev = curr
    }

    return total
  } catch (e) {
    console.error(`Error converting Roman numeral "${roman}" to number:`, e)
    return 0
  }
}

// Calculate TF-IDF for a document
function calculateTFIDF(
  terms: string[],
  document: WeightedFeature[],
  idfValues: Record<string, number>,
): Record<string, number> {
  const tfidf: Record<string, number> = {}

  // Create a map of term to weight for faster lookup
  const termWeightMap: Record<string, number> = {}
  let totalWeight = 0

  for (const feature of document) {
    termWeightMap[feature.term] = feature.weight
    totalWeight += feature.weight
  }

  // Calculate TF-IDF for each term
  for (const term of terms) {
    // Term frequency with weight
    const tf = (termWeightMap[term] || 0) / (totalWeight || 1)
    // Get IDF value (default to 1 if not found)
    const idf = idfValues[term] || 1
    // Calculate TF-IDF
    tfidf[term] = tf * idf
  }

  return tfidf
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(vecA: Record<string, number>, vecB: Record<string, number>): number {
  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (const key in vecA) {
    if (vecB[key]) {
      dotProduct += vecA[key] * vecB[key]
    }
    normA += vecA[key] * vecA[key]
  }

  for (const key in vecB) {
    normB += vecB[key] * vecB[key]
  }

  // Avoid division by zero
  if (normA === 0 || normB === 0) return 0

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}

// Generate n-grams from text
function generateNGrams(text: string, n: number): string[] {
  if (!text || text.length < n) return []

  const ngrams: string[] = []
  for (let i = 0; i <= text.length - n; i++) {
    ngrams.push(text.slice(i, i + n))
  }
  return ngrams
}

// List of known major franchises for special handling
const FRANCHISE_KEYWORDS = {
  "harry potter": ["harry potter"],
  "star wars": ["star wars", "skywalker"],
  "lord of the rings": ["lord of the rings", "hobbit", "middle earth"],
  marvel: ["marvel", "avengers", "iron man", "captain america", "thor", "hulk", "black widow", "hawkeye"],
  "fast and furious": ["fast and furious", "fast & furious"],
  "james bond": ["james bond", "007"],
  "mission impossible": ["mission impossible"],
  "jurassic park": ["jurassic park", "jurassic world"],
  "indiana jones": ["indiana jones"],
  "star trek": ["star trek"],
  batman: ["batman", "dark knight"],
  "spider man": ["spider man", "spider-man", "spiderman"],
  "x men": ["x men", "x-men"],
  transformers: ["transformers"],
  terminator: ["terminator"],
  alien: ["alien", "aliens", "prometheus"],
  predator: ["predator"],
  matrix: ["matrix"],
  "pirates of the caribbean": ["pirates of the caribbean"],
  "hunger games": ["hunger games"],
  twilight: ["twilight"],
  divergent: ["divergent"],
  "maze runner": ["maze runner"],
  "toy story": ["toy story"],
  shrek: ["shrek"],
  "despicable me": ["despicable me", "minions"],
  "ice age": ["ice age"],
  "kung fu panda": ["kung fu panda"],
  "how to train your dragon": ["how to train your dragon"],
}

// Check if a movie belongs to a known franchise
function identifyFranchise(title: string): string | null {
  if (!title) return null

  const lowerTitle = title.toLowerCase()

  for (const [franchise, keywords] of Object.entries(FRANCHISE_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerTitle.includes(keyword)) {
        return franchise
      }
    }
  }

  return null
}

// Extract base title (remove sequel indicators)
function extractBaseTitle(title: string): string {
  if (!title) return ""

  try {
    // Check for known franchises first
    const franchise = identifyFranchise(title)
    if (franchise) {
      return franchise
    }

    // Common sequel patterns to remove
    const sequelPatterns = [
      /\s+\d+$/i, // "Movie 2"
      /\s+part\s+\d+$/i, // "Movie Part 2"
      /\s+chapter\s+\d+$/i, // "Movie Chapter 2"
      /\s+episode\s+\d+$/i, // "Movie Episode 2"
      /\s+\d+:\s+.+$/i, // "Movie 2: Subtitle"
      /\s+part\s+\d+:\s+.+$/i, // "Movie Part 2: Subtitle"
      /\s+chapter\s+\d+:\s+.+$/i, // "Movie Chapter 2: Subtitle"
      /\s+episode\s+\d+:\s+.+$/i, // "Movie Episode 2: Subtitle"
      /\s+[ivx]+$/i, // "Movie II" (Roman numerals)
      /\s+part\s+[ivx]+$/i, // "Movie Part II" (Roman numerals)
      /\s+chapter\s+[ivx]+$/i, // "Movie Chapter II" (Roman numerals)
      /\s+episode\s+[ivx]+$/i, // "Movie Episode II" (Roman numerals)
      /\s+[ivx]+:\s+.+$/i, // "Movie II: Subtitle" (Roman numerals)
      /\s+part\s+[ivx]+:\s+.+$/i, // "Movie Part II: Subtitle"
      /\s+the\s+sequel$/i, // "Movie The Sequel"
      /\s+returns$/i, // "Movie Returns"
      /\s+reloaded$/i, // "Movie Reloaded"
      /\s+revolutions$/i, // "Movie Revolutions"
      /\s+resurrection$/i, // "Movie Resurrection"
      /\s+reborn$/i, // "Movie Reborn"
      /\s+revenge$/i, // "Movie Revenge"
      /\s+strikes\s+back$/i, // "Movie Strikes Back"
      /\s+the\s+beginning$/i, // "Movie The Beginning"
      /\s+a\s+new\s+.+$/i, // "Movie A New Hope"
      /\s+the\s+return\s+of\s+.+$/i, // "Movie The Return of X"
      /\s+the\s+last\s+.+$/i, // "Movie The Last X"
      /\s+the\s+final\s+.+$/i, // "Movie The Final X"
      /\s+the\s+rise\s+of\s+.+$/i, // "Movie The Rise of X"
      /\s+the\s+fall\s+of\s+.+$/i, // "Movie The Fall of X"
      /:\s+.+$/, // "Movie: Subtitle"
      /\s+and\s+the\s+.+$/i, // "Harry Potter and the X" -> "Harry Potter"
    ]

    let baseTitle = title.toLowerCase()

    // Try each pattern and remove if found
    for (const pattern of sequelPatterns) {
      try {
        baseTitle = baseTitle.replace(pattern, "")
      } catch (e) {
        console.error(`Error applying pattern to title "${title}":`, e)
        // Continue with next pattern
      }
    }

    return baseTitle.trim()
  } catch (e) {
    console.error(`Error extracting base title from "${title}":`, e)
    return title ? title.toLowerCase().trim() : ""
  }
}

// Check if two titles are likely from the same franchise
function isSameFranchise(title1: string, title2: string): boolean {
  if (!title1 || !title2) return false

  try {
    // Check for known franchises first
    const franchise1 = identifyFranchise(title1)
    const franchise2 = identifyFranchise(title2)

    if (franchise1 && franchise2 && franchise1 === franchise2) {
      return true
    }

    const base1 = extractBaseTitle(title1)
    const base2 = extractBaseTitle(title2)

    // If base titles are the same or very similar
    if (base1 === base2) return true

    // If one is a substring of the other (for shortened titles)
    if (base1.includes(base2) || base2.includes(base1)) {
      // Make sure the shorter one is at least 4 chars to avoid false positives
      // Reduced from 5 to 4 to catch more franchise matches
      const minLength = Math.min(base1.length, base2.length)
      if (minLength >= 4) return true
    }

    // Check for numeric sequels (e.g., "Movie 1" and "Movie 2")
    try {
      const numericPattern = /^(.+?)\s+(\d+)$/i
      const match1 = title1.match(numericPattern)
      const match2 = title2.match(numericPattern)

      if (match1 && match2 && match1[1].trim().toLowerCase() === match2[1].trim().toLowerCase()) {
        return true
      }
    } catch (e) {
      console.error(`Error checking numeric sequels for "${title1}" and "${title2}":`, e)
    }

    // Check for Roman numeral sequels (e.g., "Movie I" and "Movie II")
    try {
      const romanPattern = /^(.+?)\s+([ivx]+)$/i
      const romanMatch1 = title1.match(romanPattern)
      const romanMatch2 = title2.match(romanPattern)

      if (romanMatch1 && romanMatch2 && romanMatch1[1].trim().toLowerCase() === romanMatch2[1].trim().toLowerCase()) {
        return true
      }
    } catch (e) {
      console.error(`Error checking Roman numeral sequels for "${title1}" and "${title2}":`, e)
    }

    // Check mixed cases (numeric vs Roman)
    try {
      const numericPattern = /^(.+?)\s+(\d+)$/i
      const romanPattern = /^(.+?)\s+([ivx]+)$/i

      const match1 = title1.match(numericPattern)
      const romanMatch2 = title2.match(romanPattern)

      if (match1 && romanMatch2 && match1[1].trim().toLowerCase() === romanMatch2[1].trim().toLowerCase()) {
        const num1 = Number.parseInt(match1[2])
        const num2 = romanToNumber(romanMatch2[2])
        return !isNaN(num1) && num2 > 0 // Both are valid numbers
      }

      const romanMatch1 = title1.match(romanPattern)
      const match2 = title2.match(numericPattern)

      if (romanMatch1 && match2 && romanMatch1[1].trim().toLowerCase() === match2[1].trim().toLowerCase()) {
        const num1 = romanToNumber(romanMatch1[2])
        const num2 = Number.parseInt(match2[2])
        return num1 > 0 && !isNaN(num2) // Both are valid numbers
      }
    } catch (e) {
      console.error(`Error checking mixed cases for "${title1}" and "${title2}":`, e)
    }

    // Additional check for common franchise patterns
    try {
      const franchisePatterns = [/trilogy/i, /saga/i, /series/i, /universe/i, /collection/i, /chronicles/i]

      // Check if both titles contain the same franchise indicator
      for (const pattern of franchisePatterns) {
        if (pattern.test(title1) && pattern.test(title2)) {
          return true
        }
      }
    } catch (e) {
      console.error(`Error checking franchise patterns for "${title1}" and "${title2}":`, e)
    }

    return false
  } catch (e) {
    console.error(`Error comparing franchises for "${title1}" and "${title2}":`, e)
    return false
  }
}

// Process title with n-grams and franchise detection
function processTitleWithFranchiseDetection(title: string): WeightedFeature[] {
  if (!title) return []

  // Basic preprocessing
  const cleanTitle = title.toLowerCase().replace(/[^\w\s]/g, "")

  // Get individual words
  const words = cleanTitle.split(/\s+/).filter((word) => word.length > 1)

  // Generate character-level n-grams for better partial matching
  const bigrams = generateNGrams(cleanTitle.replace(/\s+/g, ""), 2)
  const trigrams = generateNGrams(cleanTitle.replace(/\s+/g, ""), 3)

  // Extract base title (without sequel indicators)
  const baseTitle = extractBaseTitle(title)
  const baseWords = baseTitle.split(/\s+/).filter((word) => word.length > 1)

  // Combine all features with appropriate weights
  const features: WeightedFeature[] = [
    // Base title gets highest priority (for franchise matching)
    ...baseWords.map((word) => ({ term: `base_${word}`, weight: WEIGHTS.baseTitle })),

    // Regular title words
    ...words.map((word) => ({ term: `word_${word}`, weight: WEIGHTS.title })),

    // N-grams for partial matching
    ...bigrams.map((bg) => ({ term: `bg_${bg}`, weight: WEIGHTS.titleBigram })),
    ...trigrams.map((tg) => ({ term: `tg_${tg}`, weight: WEIGHTS.titleTrigram })),
  ]

  return features
}

// Process movie data into weighted feature vectors
function processMovieFeatures(movie: MovieData): WeightedFeature[] {
  try {
    // Combine all features with different weights
    const features: WeightedFeature[] = []

    // Process title with enhanced franchise detection (highest weight)
    if (movie.title) {
      try {
        const titleFeatures = processTitleWithFranchiseDetection(movie.title)
        features.push(...titleFeatures)
      } catch (e) {
        console.error(`Error processing title for movie ${movie.id}:`, e)
      }
    }

    // Process actors (high weight)
    if (movie.actors && movie.actors.length) {
      try {
        const actorTerms = movie.actors.flatMap((actor) => {
          try {
            return preprocessText(actor).map((term) => ({ term: `actor_${term}`, weight: WEIGHTS.actors }))
          } catch (e) {
            console.error(`Error preprocessing actor "${actor}":`, e)
            return []
          }
        })
        features.push(...actorTerms)
      } catch (e) {
        console.error(`Error processing actors for movie ${movie.id}:`, e)
      }
    }

    // Process director (medium weight)
    if (movie.director) {
      try {
        const directorTerms = preprocessText(movie.director).map((term) => ({
          term: `director_${term}`,
          weight: WEIGHTS.director,
        }))
        features.push(...directorTerms)
      } catch (e) {
        console.error(`Error processing director for movie ${movie.id}:`, e)
      }
    }

    // Process genres (high weight)
    if (movie.genres && movie.genres.length) {
      try {
        const genreFeatures = movie.genres.map((genre) => ({
          term: `genre_${genre.toLowerCase()}`,
          weight: WEIGHTS.genres,
        }))
        features.push(...genreFeatures)
      } catch (e) {
        console.error(`Error processing genres for movie ${movie.id}:`, e)
      }
    }

    // Process keywords (medium weight)
    if (movie.keywords && movie.keywords.length) {
      try {
        const keywordFeatures = movie.keywords.map((keyword) => ({
          term: `keyword_${keyword.toLowerCase()}`,
          weight: WEIGHTS.keywords,
        }))
        features.push(...keywordFeatures)
      } catch (e) {
        console.error(`Error processing keywords for movie ${movie.id}:`, e)
      }
    }

    // Process overview (standard weight)
    if (movie.overview) {
      try {
        const overviewTerms = preprocessText(movie.overview).map((term) => ({
          term: `overview_${term}`,
          weight: WEIGHTS.overview,
        }))
        features.push(...overviewTerms)
      } catch (e) {
        console.error(`Error processing overview for movie ${movie.id}:`, e)
      }
    }

    return features
  } catch (e) {
    console.error(`Error processing features for movie ${movie.id}:`, e)
    return []
  }
}

// Calculate IDF values for a collection of documents
function calculateIDF(documents: WeightedFeature[][]): Record<string, number> {
  const idf: Record<string, number> = {}
  const termDocumentCount: Record<string, number> = {}
  const totalDocuments = documents.length || 1 // Avoid division by zero

  // Count documents containing each term
  for (const doc of documents) {
    // Create a set of unique terms in this document
    const uniqueTerms = new Set(doc.map((feature) => feature.term))

    // Increment document count for each unique term
    uniqueTerms.forEach((term) => {
      termDocumentCount[term] = (termDocumentCount[term] || 0) + 1
    })
  }

  // Calculate IDF for each term
  for (const term in termDocumentCount) {
    // IDF = log(totalDocuments / documentsWithTerm)
    idf[term] = Math.log(totalDocuments / (termDocumentCount[term] || 1))
  }

  return idf
}

// Calculate feature matches between two movies
function calculateFeatureMatches(targetMovie: MovieData, candidateMovie: MovieData): FeatureMatches {
  const matches: FeatureMatches = {
    titleMatch: false,
    actorMatches: 0,
    directorMatch: false,
    genreMatches: 0,
    keywordMatches: 0,
    overviewMatches: 0,
    totalMatches: 0,
  }

  // Check for franchise match
  matches.titleMatch = isSameFranchise(targetMovie.title, candidateMovie.title)

  // If it's a franchise match, give it a high weight
  if (matches.titleMatch) {
    matches.totalMatches += 3 // Increased from 2 to 3 for stronger franchise matching
  }

  // Check director match
  if (targetMovie.director && candidateMovie.director) {
    matches.directorMatch = targetMovie.director.toLowerCase() === candidateMovie.director.toLowerCase()
    if (matches.directorMatch) matches.totalMatches++
  }

  // Check actor matches - require at least 2 shared actors to count as a match
  if (targetMovie.actors && candidateMovie.actors) {
    const targetActors = new Set(targetMovie.actors.map((a) => a.toLowerCase()))
    candidateMovie.actors.forEach((actor) => {
      if (targetActors.has(actor.toLowerCase())) {
        matches.actorMatches++
      }
    })
    if (matches.actorMatches >= 2) matches.totalMatches++ // Only count if 2+ actors match
  }

  // Check genre matches - require at least 2 shared genres to count as a match
  if (targetMovie.genres && candidateMovie.genres) {
    const targetGenres = new Set(targetMovie.genres.map((g) => g.toLowerCase()))
    candidateMovie.genres.forEach((genre) => {
      if (targetGenres.has(genre.toLowerCase())) {
        matches.genreMatches++
      }
    })
    if (matches.genreMatches >= 2) matches.totalMatches++ // Only count if 2+ genres match
  }

  // Check keyword matches - require at least 3 shared keywords to count as a match
  if (targetMovie.keywords && candidateMovie.keywords) {
    const targetKeywords = new Set(targetMovie.keywords.map((k) => k.toLowerCase()))
    candidateMovie.keywords.forEach((keyword) => {
      if (targetKeywords.has(keyword.toLowerCase())) {
        matches.keywordMatches++
      }
    })
    if (matches.keywordMatches >= 3) matches.totalMatches++ // Only count if 3+ keywords match
  }

  // Check overview matches - require at least 5 significant shared words
  if (targetMovie.overview && candidateMovie.overview) {
    const targetWords = new Set(
      preprocessText(targetMovie.overview).filter((word) => word.length > 4), // Only consider significant words
    )

    const candidateWords = preprocessText(candidateMovie.overview).filter((word) => word.length > 4)

    candidateWords.forEach((word) => {
      if (targetWords.has(word)) {
        matches.overviewMatches++
      }
    })

    if (matches.overviewMatches >= 5) {
      // Increased from 3 to 5
      matches.totalMatches++
    }
  }

  return matches
}

// Post-process similarity scores to boost franchise matches
function boostFranchiseMatches(
  targetMovie: MovieData,
  similarities: { movie: any; score: number; matches: FeatureMatches }[],
): { movie: any; score: number; matches: FeatureMatches }[] {
  return similarities.map((item) => {
    // Check if movies are from the same franchise
    if (item.matches.titleMatch) {
      // Get the franchise name if available
      const franchise = identifyFranchise(targetMovie.title)

      // Apply different boost factors based on franchise
      let boostFactor = 3.0 // Default boost factor

      if (franchise && Object.keys(FRANCHISE_KEYWORDS).includes(franchise)) {
        // Major franchises get a higher boost
        boostFactor = 4.0
      }

      // Significantly boost the similarity score for franchise matches
      return {
        movie: item.movie,
        score: Math.min(1, item.score * boostFactor), // Boost by factor, cap at 1
        matches: item.matches,
      }
    }

    // Apply a penalty to very recent movies (2023-2024) unless they're very similar
    const movieYear = item.movie.releaseDate ? new Date(item.movie.releaseDate).getFullYear() : 0
    if (movieYear >= 2023 && item.score < 0.5) {
      return {
        movie: item.movie,
        score: item.score * 0.5, // Reduce score by 50% for recent movies with low similarity
        matches: item.matches,
      }
    }

    return item
  })
}

// Detect if a movie title suggests it's part of a series
function isLikelyPartOfSeries(title: string): boolean {
  if (!title) return false

  // Check for known franchises first
  if (identifyFranchise(title)) {
    return true
  }

  // Common patterns that indicate a movie is part of a series
  const seriesPatterns = [
    /\s+\d+$/i, // "Movie 2"
    /\s+part\s+\d+$/i, // "Movie Part 2"
    /\s+chapter\s+\d+$/i, // "Movie Chapter 2"
    /\s+episode\s+\d+$/i, // "Movie Episode 2"
    /\s+[ivx]+$/i, // "Movie II" (Roman numerals)
    /\s+part\s+[ivx]+$/i, // "Movie Part II" (Roman numerals)
    /\s+chapter\s+[ivx]+$/i, // "Movie Chapter II" (Roman numerals)
    /\s+episode\s+[ivx]+$/i, // "Movie Episode II" (Roman numerals)
    /\s+\d+:\s+.+$/i, // "Movie 2: Subtitle"
    /\s+[ivx]+:\s+.+$/i, // "Movie II: Subtitle"
    /\s+the\s+sequel$/i, // "Movie The Sequel"
    /\s+returns$/i, // "Movie Returns"
    /\s+reloaded$/i, // "Movie Reloaded"
    /trilogy/i, // "Movie Trilogy"
    /saga/i, // "Movie Saga"
  ]

  for (const pattern of seriesPatterns) {
    if (pattern.test(title)) {
      return true
    }
  }

  return false
}

// Add a list of major franchises that should show more sequels
const MAJOR_FRANCHISES = Object.keys(FRANCHISE_KEYWORDS)

// Get content-based recommendations using TF-IDF and cosine similarity
export async function getContentBasedSimilarityRecommendations(movieId: number, limit = 6): Promise<any[]> {
  const startTime = Date.now()
  try {
    // Check cache first
    const cacheKey = `similar_movies_${movieId}_${limit}`
    // Force clear cache for testing
    similarMoviesCache.flushAll()

    const cachedResults = similarMoviesCache.get(cacheKey)

    if (cachedResults) {
      console.log(`Using cached similar movies for movie ${movieId}`)
      return cachedResults
    }

    console.log(`Calculating similar movies for movie ${movieId}`)
    const supabase = getSupabaseServerClient()

    // Step 1: Get the target movie with all related data in a single query
    let moviesWithRelations
    try {
      const { data, error } = await supabase
        .from("movies")
        .select(`
          movie_id,
          movie_title,
          overview,
          poster_path,
          release_date,
          movie_directors (
            directors (
              director_name
            )
          ),
          movie_actors (
            actors (
              actor_name
            )
          ),
          movie_genres (
            genres (
              genre_name
            )
          ),
          movie_keywords (
            keywords (
              keyword_name
            )
          )
        `)
        .eq("movie_id", movieId)
        .limit(1)

      if (error) {
        console.error("Error fetching target movie:", error)
        throw new Error("Target movie not found")
      }

      moviesWithRelations = data
    } catch (e) {
      console.error(`Error fetching target movie ${movieId}:`, e)
      return []
    }

    if (!moviesWithRelations || moviesWithRelations.length === 0) {
      console.warn(`No data found for target movie ${movieId}`)
      return []
    }

    const targetMovieData = moviesWithRelations[0]

    // Extract data from the joined results
    const director = targetMovieData.movie_directors?.[0]?.directors?.director_name || ""

    const actors =
      targetMovieData.movie_actors
        ?.map((a: any) => a.actors?.actor_name || "")
        .filter(Boolean)
        .slice(0, 5) || []

    const genres = targetMovieData.movie_genres?.map((g: any) => g.genres?.genre_name || "").filter(Boolean) || []

    const keywords =
      targetMovieData.movie_keywords?.map((k: any) => k.keywords?.keyword_name || "").filter(Boolean) || []

    // Create target movie object with all features
    const targetMovie: MovieData = {
      id: targetMovieData.movie_id,
      title: targetMovieData.movie_title,
      overview: targetMovieData.overview || "",
      director,
      actors,
      genres,
      keywords,
      posterPath: targetMovieData.poster_path,
      releaseDate: targetMovieData.release_date,
    }

    // Step 2: Get a diverse batch of movies to compare with (not just popular ones)
    let candidateMoviesData
    try {
      // First get movies with matching genres for better candidates
      const { data: genreData } = await supabase.from("movie_genres").select("genre_id").eq("movie_id", movieId)

      const genreIds = genreData?.map((g) => g.genre_id) || []

      // Get a mix of movies: some by matching genres, some random, some popular
      const { data, error } = await supabase
        .from("movies")
        .select(`
          movie_id,
          movie_title,
          overview,
          poster_path,
          release_date,
          popularity,
          movie_directors (
            directors (
              director_name
            )
          ),
          movie_actors (
            actors (
              actor_name
            )
          ),
          movie_genres (
            genres (
              genre_name
            )
          ),
          movie_keywords (
            keywords (
              keyword_name
            )
          )
        `)
        .neq("movie_id", movieId)
        .order("movie_id", { ascending: false }) // Reverse ID order to avoid bias
        .limit(150) // Increased from 100 to get more diverse candidates

      if (error) {
        console.error("Error fetching candidate movies:", error)
        throw new Error("Failed to fetch candidate movies")
      }

      // Shuffle the results to avoid bias toward first movies in DB
      candidateMoviesData = data.sort(() => Math.random() - 0.5)
    } catch (e) {
      console.error(`Error fetching candidate movies for ${movieId}:`, e)
      return []
    }

    if (!candidateMoviesData) {
      console.warn(`No candidate movies found for ${movieId}`)
      return []
    }

    // Step 3: Process all movies to extract features
    const candidateMovies: MovieData[] = candidateMoviesData.map((movie) => {
      // Extract data from the joined results
      const director = movie.movie_directors?.[0]?.directors?.director_name || ""

      const actors =
        movie.movie_actors
          ?.map((a: any) => a.actors?.actor_name || "")
          .filter(Boolean)
          .slice(0, 5) || []

      const genres = movie.movie_genres?.map((g: any) => g.genres?.genre_name || "").filter(Boolean) || []

      const keywords = movie.movie_keywords?.map((k: any) => k.keywords?.keyword_name || "").filter(Boolean) || []

      return {
        id: movie.movie_id,
        title: movie.movie_title,
        overview: movie.overview || "",
        director,
        actors,
        genres,
        keywords,
        posterPath: movie.poster_path,
        releaseDate: movie.release_date,
      }
    })

    // Step 4: Process features for all movies
    let targetFeatures
    try {
      targetFeatures = processMovieFeatures(targetMovie)
    } catch (e) {
      console.error(`Error processing features for target movie ${movieId}:`, e)
      return []
    }

    const candidateFeatures = candidateMovies.map((movie) => {
      try {
        return processMovieFeatures(movie)
      } catch (e) {
        console.error(`Error processing features for candidate movie ${movie.id}:`, e)
        return []
      }
    })

    // Step 5: Calculate IDF values from all documents
    let idfValues
    let allFeatures
    try {
      allFeatures = [targetFeatures, ...candidateFeatures]
      idfValues = calculateIDF(allFeatures)
    } catch (e) {
      console.error(`Error calculating IDF values for ${movieId}:`, e)
      return []
    }

    // Step 6: Create a set of all unique terms
    const allTerms = new Set<string>()
    allFeatures.forEach((features) => {
      features.forEach((feature) => {
        allTerms.add(feature.term)
      })
    })

    // Step 7: Calculate TF-IDF vectors
    let targetTFIDF
    try {
      targetTFIDF = calculateTFIDF(Array.from(allTerms), targetFeatures, idfValues)
    } catch (e) {
      console.error(`Error calculating TF-IDF for target movie ${movieId}:`, e)
      return []
    }

    // Step 8: Calculate similarities and feature matches for each candidate movie
    const similarities = candidateMovies.map((movie, index) => {
      try {
        const candidateTFIDF = calculateTFIDF(Array.from(allTerms), candidateFeatures[index], idfValues)
        const similarity = cosineSimilarity(targetTFIDF, candidateTFIDF)
        const featureMatches = calculateFeatureMatches(targetMovie, movie)

        return {
          movie: {
            id: movie.id,
            title: movie.title,
            posterPath: movie.posterPath,
            releaseDate: movie.releaseDate,
          },
          score: similarity,
          matches: featureMatches,
        }
      } catch (e) {
        console.error(`Error calculating similarity for candidate movie ${movie.id}:`, e)
        return {
          movie: {
            id: movie.id,
            title: movie.title,
            posterPath: movie.posterPath,
            releaseDate: movie.releaseDate,
          },
          score: 0,
          matches: {
            titleMatch: false,
            actorMatches: 0,
            directorMatch: false,
            genreMatches: 0,
            keywordMatches: 0,
            overviewMatches: 0,
            totalMatches: 0,
          },
        }
      }
    })

    // Step 9: Apply franchise boosting
    let boostedSimilarities
    try {
      boostedSimilarities = boostFranchiseMatches(targetMovie, similarities)
    } catch (e) {
      console.error(`Error boosting franchise matches for ${movieId}:`, e)
      boostedSimilarities = similarities
    }

    // Step 10: Sort by feature matches first, then by similarity score
    boostedSimilarities.sort((a, b) => {
      // First sort by total number of feature matches (descending)
      if (b.matches.totalMatches !== a.matches.totalMatches) {
        return b.matches.totalMatches - a.matches.totalMatches
      }

      // If same number of matches, use similarity score as tiebreaker
      // But require a minimum similarity threshold to avoid weak matches
      const MIN_SIMILARITY = 0.1
      if (a.score < MIN_SIMILARITY && b.score >= MIN_SIMILARITY) return 1
      if (b.score < MIN_SIMILARITY && a.score >= MIN_SIMILARITY) return -1

      // Otherwise sort by similarity score
      return b.score - a.score
    })

    // Add diversity to results by limiting movies from the same franchise
    const results = []
    const franchiseCounts = new Map<string, number>()

    for (const item of boostedSimilarities) {
      // Extract base title to identify franchise
      const baseTitle = extractBaseTitle(item.movie.title)
      const franchiseCount = franchiseCounts.get(baseTitle) || 0

      // Check if this is a major franchise
      const isMajorFranchise = MAJOR_FRANCHISES.some(
        (franchise) => baseTitle.includes(franchise) || franchise.includes(baseTitle),
      )

      // Allow more movies from major franchises (4 instead of 2)
      const franchiseLimit = isMajorFranchise ? 4 : 2

      // Limit to max franchiseLimit movies from the same franchise
      if (franchiseCount < franchiseLimit) {
        results.push({
          ...item.movie,
          matchInfo: {
            totalMatches: item.matches.totalMatches,
            titleMatch: item.matches.titleMatch,
            actorMatches: item.matches.actorMatches,
            directorMatch: item.matches.directorMatch,
            genreMatches: item.matches.genreMatches,
            keywordMatches: item.matches.keywordMatches,
            overviewMatches: item.matches.overviewMatches,
            similarityScore: item.score,
            isFranchise: item.matches.titleMatch,
          },
        })

        franchiseCounts.set(baseTitle, franchiseCount + 1)

        // Stop once we have enough results
        if (results.length >= limit) break
      }
    }

    // Cache the results
    similarMoviesCache.set(cacheKey, results)

    return results
  } catch (error: any) {
    console.error("Error in content-based similarity:", error)
    return [] // Return empty array on error
  } finally {
    const timeTaken = Date.now() - startTime
    console.log(`Content-based recommendations completed in ${timeTaken}ms`)
  }
}

// Add this new function to get all movies in a franchise
export async function getAllFranchiseMovies(movieId: number): Promise<any[]> {
  try {
    const supabase = getSupabaseServerClient()

    // First get the movie to determine its franchise
    const { data: movieData } = await supabase
      .from("movies")
      .select("movie_id, movie_title")
      .eq("movie_id", movieId)
      .single()

    if (!movieData) return []

    // Check if this movie belongs to a known franchise
    const franchiseName = identifyFranchise(movieData.movie_title)

    if (franchiseName) {
      // Get all movies in this franchise using the keywords
      const keywords = FRANCHISE_KEYWORDS[franchiseName]

      if (!keywords || keywords.length === 0) return []

      // Build a query to find all movies in this franchise
      let query = supabase.from("movies").select("movie_id, movie_title, poster_path, release_date")

      // Add conditions for each keyword
      if (keywords.length === 1) {
        query = query.ilike("movie_title", `%${keywords[0]}%`)
      } else {
        // For multiple keywords, use or conditions
        const conditions = keywords.map((keyword) => `movie_title.ilike.%${keyword}%`).join(",")
        query = query.or(conditions)
      }

      // Order by release date
      const { data: franchiseMovies } = await query.order("release_date", { ascending: true })

      if (!franchiseMovies || franchiseMovies.length === 0) return []

      return franchiseMovies.map((movie) => ({
        id: movie.movie_id,
        title: movie.movie_title,
        posterPath: movie.poster_path,
        releaseDate: movie.release_date,
        isFranchise: true,
      }))
    }

    // If not a known franchise, use the base title approach
    const baseTitle = extractBaseTitle(movieData.movie_title)

    // Get all movies that might be in the same franchise
    const { data: potentialFranchiseMovies } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, release_date")
      .order("release_date", { ascending: true })

    if (!potentialFranchiseMovies) return []

    // Filter to only include movies in the same franchise
    const franchiseMovies = potentialFranchiseMovies.filter((movie) =>
      isSameFranchise(movieData.movie_title, movie.movie_title),
    )

    // Format the response
    return franchiseMovies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      isFranchise: true,
    }))
  } catch (error) {
    console.error("Error getting franchise movies:", error)
    return []
  }
}
