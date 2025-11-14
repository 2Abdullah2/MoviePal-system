import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a direct Supabase client without relying on cookies or headers
function getDirectSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
  })
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const query = url.searchParams.get("query")

    if (!query || query.length < 2) {
      return NextResponse.json({ suggestions: [], didYouMean: null })
    }

    // Use direct Supabase client
    const supabase = getDirectSupabaseClient()

    const { data, error } = await supabase
      .from("movies")
      .select("movie_id, movie_title")
      .ilike("movie_title", `%${query}%`)
      .limit(10)

    if (error) {
      console.error("Error fetching search suggestions:", error)
      return NextResponse.json({ suggestions: [], didYouMean: null })
    }

    const suggestions = data.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      exact: movie.movie_title.toLowerCase() === query.toLowerCase(),
    }))

    // Simple "did you mean" logic - just for demonstration
    let didYouMean = null
    if (suggestions.length > 0 && !suggestions.some((s) => s.exact)) {
      didYouMean = suggestions[0].title
    }

    return NextResponse.json({ suggestions, didYouMean })
  } catch (error) {
    console.error("Error in search suggestions API:", error)
    return NextResponse.json({ suggestions: [], didYouMean: null })
  }
}
