import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Default genres to use as fallback if database query fails
const fallbackGenres = [
  { genre_id: 1, genre_name: "Action" },
  { genre_id: 2, genre_name: "Adventure" },
  { genre_id: 3, genre_name: "Animation" },
  { genre_id: 4, genre_name: "Comedy" },
  { genre_id: 5, genre_name: "Crime" },
  { genre_id: 6, genre_name: "Documentary" },
  { genre_id: 7, genre_name: "Drama" },
  { genre_id: 8, genre_name: "Family" },
  { genre_id: 9, genre_name: "Fantasy" },
  { genre_id: 10, genre_name: "History" },
  { genre_id: 11, genre_name: "Horror" },
  { genre_id: 12, genre_name: "Music" },
  { genre_id: 13, genre_name: "Mystery" },
  { genre_id: 14, genre_name: "Romance" },
  { genre_id: 15, genre_name: "Science Fiction" },
  { genre_id: 16, genre_name: "Thriller" },
  { genre_id: 17, genre_name: "War" },
  { genre_id: 18, genre_name: "Western" },
]

export async function GET() {
  try {
    // Create a Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      console.warn("Missing Supabase environment variables, using fallback genres")
      return NextResponse.json({ genres: fallbackGenres })
    }

    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

    // Fetch genres from the database
    const { data: genres, error } = await supabase
      .from("genres")
      .select("genre_id, genre_name")
      .order("genre_name", { ascending: true })

    if (error) {
      console.error("Error fetching genres:", error)
      console.warn("Using fallback genres due to database error")
      return NextResponse.json({ genres: fallbackGenres })
    }

    if (!genres || genres.length === 0) {
      console.warn("No genres found in database, using fallback genres")
      return NextResponse.json({ genres: fallbackGenres })
    }

    return NextResponse.json({ genres })
  } catch (error) {
    console.error("Error in genres API:", error)
    return NextResponse.json({ genres: fallbackGenres })
  }
}
