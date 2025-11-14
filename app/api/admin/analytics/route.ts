import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET() {
  try {
    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Get user analytics
    const { data: userStats, error: userError } = await supabase.rpc("get_user_stats")

    if (userError) {
      console.error("Error fetching user stats:", userError)
      return NextResponse.json({ error: "Failed to fetch user stats" }, { status: 500 })
    }

    // Get movie analytics
    const { data: movieStats, error: movieError } = await supabase.rpc("get_movie_stats")

    if (movieError) {
      console.error("Error fetching movie stats:", movieError)
      return NextResponse.json({ error: "Failed to fetch movie stats" }, { status: 500 })
    }

    // Get rating analytics
    const { data: ratingStats, error: ratingError } = await supabase.rpc("get_rating_stats")

    if (ratingError) {
      console.error("Error fetching rating stats:", ratingError)
      return NextResponse.json({ error: "Failed to fetch rating stats" }, { status: 500 })
    }

    return NextResponse.json({
      userStats: userStats[0] || {},
      movieStats: movieStats[0] || {},
      ratingStats: ratingStats[0] || {},
    })
  } catch (error) {
    console.error("Error in analytics API:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}
