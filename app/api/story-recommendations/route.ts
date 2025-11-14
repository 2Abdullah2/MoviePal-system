import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Create a direct Supabase client for API routes with proper error handling
const supabaseUrl = process.env.SUPABASE_URL || ""
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""

// Validate environment variables
if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase environment variables")
}

const supabase = createClient(supabaseUrl, supabaseKey)

// Cache for movie data to reduce database calls
let movieCache: any[] | null = null
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes
let lastCacheTime = 0

interface MovieData {
  movie_id: number
  movie_title: string
  overview?: string
  genres?: string[]
  poster_path?: string
  vote_average?: number
  release_date?: string
}

async function getMovies() {
  // Use cached data if available and not expired
  const now = Date.now()
  if (movieCache && now - lastCacheTime < CACHE_TTL) {
    return { data: movieCache, error: null }
  }

  // First, get all movies
  const { data: movies, error: moviesError } = await supabase
    .from("movies")
    .select("movie_id, movie_title, overview, poster_path, vote_average, release_date")
    .limit(500) // Increased limit for better results

  if (moviesError) {
    return { data: null, error: moviesError }
  }

  // For each movie, get its genres
  const moviesWithGenres = await Promise.all(
    movies.map(async (movie) => {
      // Get genre IDs for this movie
      const { data: genreJunctions, error: genreJunctionsError } = await supabase
        .from("movie_genres")
        .select("genre_id")
        .eq("movie_id", movie.movie_id)

      if (genreJunctionsError || !genreJunctions) {
        return { ...movie, genres: [] }
      }

      // Get genre names for these IDs
      const genreIds = genreJunctions.map((junction) => junction.genre_id)

      if (genreIds.length === 0) {
        return { ...movie, genres: [] }
      }

      const { data: genreData, error: genreError } = await supabase
        .from("genres")
        .select("genre_name")
        .in("genre_id", genreIds)

      if (genreError || !genreData) {
        return { ...movie, genres: [] }
      }

      const genres = genreData.map((genre) => genre.genre_name)
      return { ...movie, genres }
    }),
  )

  // Update cache
  movieCache = moviesWithGenres
  lastCacheTime = now

  return { data: moviesWithGenres, error: null }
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

// ✅ Improved word processing
function preprocessText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,!?()":]/g, "")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word))
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get("query")

    if (!query) {
      return NextResponse.json({ error: "Query parameter is required" }, { status: 400 })
    }

    // Get movies from cache or database
    const { data: movies, error } = await getMovies()

    if (error) {
      console.error("Supabase error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!movies || !Array.isArray(movies)) {
      console.error("Invalid response from Supabase:", movies)
      return NextResponse.json({ error: "Invalid response from database" }, { status: 500 })
    }

    // ✅ Improved keyword matching with stop words filtering
    const keywords = preprocessText(query + " wizard magician alien robot dinosaur memory mars magic space time loop")

    const results = movies
      .map((movie) => {
        const title = movie.movie_title?.toLowerCase() || ""
        const overview = movie.overview?.toLowerCase() || ""
        const genres = (movie.genres || []).map((g: string) => g.toLowerCase())

        // Calculate a weighted match score
        let score = 0
        const matchDetails: string[] = []

        keywords.forEach((keyword) => {
          // Title matches are weighted higher
          if (title.includes(keyword)) {
            score += 3
            matchDetails.push(`Title contains "${keyword}"`)
          }

          // Overview matches
          if (overview.includes(keyword)) {
            score += 1
            matchDetails.push(`Overview contains "${keyword}"`)
          }

          // Genre matches
          if (genres.some((g) => g.includes(keyword))) {
            score += 2
            matchDetails.push(`Genre matches "${keyword}"`)
          }
        })

        return {
          movie: {
            id: movie.movie_id,
            movie_title: movie.movie_title,
            overview: movie.overview,
            genres: movie.genres,
            posterPath: movie.poster_path || "/placeholder.svg",
            voteAverage: movie.vote_average || 0,
            releaseDate: movie.release_date || "",
          },
          score,
          match_details: matchDetails,
          match_level: score > 6 ? "Excellent Match" : score > 3 ? "Good Match" : "Possible Match",
        }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 30)

    return NextResponse.json(results)
  } catch (error: any) {
    console.error("Error in story recommendations API:", error)
    return NextResponse.json({ error: error.message || "Unknown error occurred" }, { status: 500 })
  }
}
