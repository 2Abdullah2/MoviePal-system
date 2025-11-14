import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const movieId = Number.parseInt(params.id)

    if (isNaN(movieId)) {
      return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 })
    }

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Get the movie poster path
    const { data, error } = await supabase.from("movies").select("poster_path").eq("movie_id", movieId).single()

    if (error) {
      console.error("Error fetching movie poster:", error)
      return NextResponse.json({ error: "Failed to fetch movie poster" }, { status: 500 })
    }

    if (!data || !data.poster_path) {
      return NextResponse.json({ error: "Movie poster not found" }, { status: 404 })
    }

    return NextResponse.json({ posterPath: data.poster_path })
  } catch (error) {
    console.error("Error in movie poster API:", error)
    return NextResponse.json({ error: "Failed to fetch movie poster" }, { status: 500 })
  }
}
