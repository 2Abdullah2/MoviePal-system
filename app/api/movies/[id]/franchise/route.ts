import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Create a Supabase client
const supabaseUrl = process.env.SUPABASE_URL || ""
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""
const supabase = createClient(supabaseUrl, supabaseKey)

// Common franchise names and patterns
const franchisePatterns = [
  // Numbered sequels
  /^(.*)\s+(\d+)$/i, // "Movie Title 2"
  /^(.*)\s+part\s+(\d+)$/i, // "Movie Title Part 2"
  /^(.*)\s+chapter\s+(\d+)$/i, // "Movie Title Chapter 2"

  // Colon-based titles
  /^(.*?):\s+(.*)$/i, // "Franchise: Subtitle"

  // Dash-based titles
  /^(.*?)\s+-\s+(.*)$/i, // "Franchise - Subtitle"
]

// Known franchise names
const knownFranchises = [
  "harry potter",
  "star wars",
  "marvel",
  "avengers",
  "fast and furious",
  "mission impossible",
  "james bond",
  "jurassic park",
  "lord of the rings",
  "the hobbit",
  "transformers",
  "pirates of the caribbean",
  "indiana jones",
  "terminator",
  "alien",
  "predator",
  "die hard",
  "matrix",
  "hunger games",
  "twilight",
  "batman",
  "superman",
  "spider-man",
  "x-men",
  "toy story",
  "shrek",
  "ice age",
  "despicable me",
  "john wick",
]

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const movieId = Number.parseInt(params.id)

    if (isNaN(movieId)) {
      return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 })
    }

    // Get the current movie
    const { data: movie, error: movieError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, release_date")
      .eq("movie_id", movieId)
      .single()

    if (movieError || !movie) {
      return NextResponse.json({ error: "Movie not found" }, { status: 404 })
    }

    const title = movie.movie_title.toLowerCase()
    let franchiseTitle = null
    let isFranchise = false

    // Check if it's a known franchise
    for (const franchise of knownFranchises) {
      if (title.includes(franchise)) {
        franchiseTitle = franchise
        isFranchise = true
        break
      }
    }

    // If not a known franchise, check patterns
    if (!isFranchise) {
      for (const pattern of franchisePatterns) {
        const match = title.match(pattern)
        if (match && match[1]) {
          franchiseTitle = match[1].trim().toLowerCase()
          isFranchise = true
          break
        }
      }
    }

    // If not part of a franchise, return empty result
    if (!isFranchise || !franchiseTitle) {
      return NextResponse.json({
        isFranchise: false,
        franchiseTitle: null,
        franchiseMovies: [],
      })
    }

    // Get other movies in the same franchise
    const { data: franchiseMovies, error: franchiseError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, release_date, vote_average")
      .ilike("movie_title", `%${franchiseTitle}%`)
      .neq("movie_id", movieId)
      .order("release_date", { ascending: true })
      .limit(10)

    if (franchiseError) {
      console.error("Error fetching franchise movies:", franchiseError)
      return NextResponse.json({ error: "Failed to fetch franchise movies" }, { status: 500 })
    }

    return NextResponse.json({
      isFranchise,
      franchiseTitle: franchiseTitle.charAt(0).toUpperCase() + franchiseTitle.slice(1),
      franchiseMovies: franchiseMovies || [],
    })
  } catch (error: any) {
    console.error("Error in franchise API:", error)
    return NextResponse.json({ error: error.message || "Unknown error occurred" }, { status: 500 })
  }
}
