import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET() {
  try {
    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Get user count
    const { count: userCount, error: userError } = await supabase.from("users").select("*", { count: "exact" })

    if (userError) {
      console.error("Error fetching user count:", userError)
      return NextResponse.json({ error: "Failed to fetch user count" }, { status: 500 })
    }

    // Get movie count
    const { count: movieCount, error: movieError } = await supabase.from("movies").select("*", { count: "exact" })

    if (movieError) {
      console.error("Error fetching movie count:", movieError)
      return NextResponse.json({ error: "Failed to fetch movie count" }, { status: 500 })
    }

    // Get rating count
    const { count: ratingCount, error: ratingError } = await supabase.from("ratings").select("*", { count: "exact" })

    if (ratingError) {
      console.error("Error fetching rating count:", ratingError)
      return NextResponse.json({ error: "Failed to fetch rating count" }, { status: 500 })
    }

    // Get request count
    const { count: requestCount, error: requestError } = await supabase
      .from("movie_requests")
      .select("*", { count: "exact" })

    if (requestError) {
      console.error("Error fetching request count:", requestError)
      return NextResponse.json({ error: "Failed to fetch request count" }, { status: 500 })
    }

    return NextResponse.json({
      userCount: userCount || 0,
      movieCount: movieCount || 0,
      ratingCount: ratingCount || 0,
      requestCount: requestCount || 0,
    })
  } catch (error) {
    console.error("Error in stats API:", error)
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
  }
}
