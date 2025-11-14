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
      return NextResponse.json({ movieIds: [] })
    }

    const userId = session.user.id
    console.log("Fetching watchlist for user:", userId)

    // Get watchlist movie IDs for the user
    const { data: watchlistItems, error: watchlistError } = await supabase
      .from("watchlist")
      .select("movie_id")
      .eq("user_id", userId)

    if (watchlistError) {
      console.error("Error fetching watchlist items:", watchlistError)
      return NextResponse.json({ error: watchlistError.message, movieIds: [] }, { status: 500 })
    }

    console.log(`Found ${watchlistItems?.length || 0} watchlist items`)

    // Extract just the movie IDs
    const movieIds = watchlistItems.map((item) => item.movie_id)

    return NextResponse.json({ movieIds })
  } catch (error) {
    console.error("Error in watchlist API route:", error)
    return NextResponse.json({ error: "Internal server error", movieIds: [] }, { status: 500 })
  }
}
