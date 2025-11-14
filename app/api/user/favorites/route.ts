import { NextResponse } from "next/server"
import { createServerActionClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET() {
  const cookieGetter = createCookieGetter()
  const supabase = createServerActionClient({ cookies: cookieGetter })

  try {
    // Get the current user
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session?.user) {
      console.log("No authenticated session found")
      return NextResponse.json({ favorites: [] })
    }

    const userId = session.user.id
    console.log("Fetching favorites for user:", userId)

    // Get favorite movie IDs for the user
    const { data: favoriteItems, error: favoritesError } = await supabase
      .from("favorites")
      .select("movie_id")
      .eq("user_id", userId)

    if (favoritesError) {
      console.error("Error fetching favorite items:", favoritesError)
      return NextResponse.json({ error: favoritesError.message, favorites: [] }, { status: 500 })
    }

    console.log(`Found ${favoriteItems?.length || 0} favorite items`)

    // Extract just the movie IDs
    const movieIds = favoriteItems.map((item) => item.movie_id)

    return NextResponse.json({ movieIds })
  } catch (error) {
    console.error("Error in favorites API route:", error)
    return NextResponse.json({ error: "Internal server error", movieIds: [] }, { status: 500 })
  }
}
