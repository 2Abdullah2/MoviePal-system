import { type NextRequest, NextResponse } from "next/server"
import { createServerActionClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET() {
  const cookieGetter = createCookieGetter()
  const supabase = createServerActionClient({ cookies: cookieGetter })

  // Get the current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { data, error } = await supabase
      .from("ratings")
      .select(`
        rating_id,
        rating,
        date_rated,
        movies (
          movie_id,
          movie_title,
          poster_path
        )
      `)
      .eq("user_id", user.id)
      .order("date_rated", { ascending: false })

    if (error) {
      throw error
    }

    return NextResponse.json({
      ratings: data.map((item) => ({
        rating_id: item.rating_id,
        movie_id: item.movies.movie_id,
        movie_title: item.movies.movie_title,
        poster_path: item.movies.poster_path,
        rating: item.rating,
        date_rated: item.date_rated,
      })),
    })
  } catch (error) {
    console.error("Error fetching ratings:", error)
    return NextResponse.json({ error: "Failed to fetch ratings" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const cookieGetter = createCookieGetter()
  const supabase = createServerActionClient({ cookies: cookieGetter })

  // Get the current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { movieId, rating } = await request.json()

    if (!movieId || !rating) {
      return NextResponse.json({ error: "Movie ID and rating are required" }, { status: 400 })
    }

    // Check if rating already exists
    const { data: existingRating } = await supabase
      .from("ratings")
      .select("rating_id")
      .eq("user_id", user.id)
      .eq("movie_id", movieId)
      .single()

    if (existingRating) {
      // Update existing rating
      const { error } = await supabase
        .from("ratings")
        .update({ rating, date_rated: new Date().toISOString() })
        .eq("rating_id", existingRating.rating_id)

      if (error) {
        throw error
      }
    } else {
      // Add new rating
      const { error } = await supabase.from("ratings").insert({
        user_id: user.id,
        movie_id: movieId,
        rating,
      })

      if (error) {
        throw error
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error adding/updating rating:", error)
    return NextResponse.json({ error: "Failed to add/update rating" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const cookieGetter = createCookieGetter()
  const supabase = createServerActionClient({ cookies: cookieGetter })

  // Get the current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { movieId } = await request.json()

    if (!movieId) {
      return NextResponse.json({ error: "Movie ID is required" }, { status: 400 })
    }

    const { error } = await supabase.from("ratings").delete().eq("user_id", user.id).eq("movie_id", movieId)

    if (error) {
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting rating:", error)
    return NextResponse.json({ error: "Failed to delete rating" }, { status: 500 })
  }
}
