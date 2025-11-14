import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("query") || ""

  if (!query || query.length < 2) {
    return NextResponse.json({ suggestions: [] })
  }

  try {
    // Create a Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

    // Get movie title suggestions based on the query
    const { data, error } = await supabase
      .from("movies")
      .select("movie_title")
      .ilike("movie_title", `%${query}%`)
      .order("popularity", { ascending: false })
      .limit(5)

    if (error) {
      console.error("Error fetching search suggestions:", error)
      return NextResponse.json({ suggestions: [] })
    }

    // Extract just the movie titles
    const suggestions = data.map((movie) => movie.movie_title)

    return NextResponse.json({ suggestions })
  } catch (error) {
    console.error("Error in search suggestions API:", error)
    return NextResponse.json({ suggestions: [] })
  }
}
