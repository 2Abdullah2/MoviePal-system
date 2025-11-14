import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const page = Number.parseInt(url.searchParams.get("page") || "1")
    const limit = 20
    const offset = (page - 1) * limit

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Get users with pagination
    const {
      data: users,
      error: usersError,
      count,
    } = await supabase
      .from("users")
      .select("user_id, username, email, full_name, is_admin, last_login", { count: "exact" })
      .range(offset, offset + limit - 1)
      .order("last_login", { ascending: false })

    if (usersError) {
      console.error("Error fetching users:", usersError)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    return NextResponse.json({
      users,
      page,
      totalPages: Math.ceil((count || 0) / limit),
      totalUsers: count || 0,
    })
  } catch (error) {
    console.error("Error in users API:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}
