import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const page = Number.parseInt(url.searchParams.get("page") || "1")
    const status = url.searchParams.get("status") || "all"
    const limit = 20
    const offset = (page - 1) * limit

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Build the query
    let query = supabase
      .from("movie_requests")
      .select(
        `
        request_id,
        title,
        description,
        status,
        created_at,
        users (
          user_id,
          username,
          email
        )
      `,
        { count: "exact" },
      )
      .order("created_at", { ascending: false })

    // Apply status filter if not "all"
    if (status !== "all") {
      query = query.eq("status", status)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data: requests, error: requestsError, count } = await query

    if (requestsError) {
      console.error("Error fetching requests:", requestsError)
      return NextResponse.json({ error: "Failed to fetch requests" }, { status: 500 })
    }

    return NextResponse.json({
      requests,
      page,
      totalPages: Math.ceil((count || 0) / limit),
      totalRequests: count || 0,
    })
  } catch (error) {
    console.error("Error in requests API:", error)
    return NextResponse.json({ error: "Failed to fetch requests" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const { title, description } = await request.json()

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Get the current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Create the request
    const { data, error } = await supabase.from("movie_requests").insert({
      user_id: user.id,
      title,
      description,
      status: "pending",
    })

    if (error) {
      console.error("Error creating request:", error)
      return NextResponse.json({ error: "Failed to create request" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in create request API:", error)
    return NextResponse.json({ error: "Failed to create request" }, { status: 500 })
  }
}
