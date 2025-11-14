import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const email = url.searchParams.get("email")
    const username = url.searchParams.get("username")

    if (!email && !username) {
      return NextResponse.json({ error: "Email or username parameter is required" }, { status: 400 })
    }

    const supabase = getSupabaseServerClient()

    // Get table structure
    const { data: tableInfo, error: tableError } = await supabase.rpc("get_table_info", { table_name: "users" })

    if (tableError) {
      console.error("Error getting table info:", tableError)
    }

    // Query based on provided parameters
    let query = supabase.from("users").select("user_id, username, email, full_name, is_admin")

    if (email) {
      // Normalize email to lowercase
      const normalizedEmail = email.toLowerCase().trim()
      query = query.ilike("email", normalizedEmail)
    }

    if (username) {
      query = query.ilike("username", username)
    }

    const { data: users, error: usersError } = await query

    if (usersError) {
      return NextResponse.json(
        {
          error: "Error querying users",
          details: usersError.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      tableStructure: tableInfo || "Table structure not available",
      usersFound: users.length,
      users: users.map((user) => ({
        id: user.user_id,
        username: user.username,
        email: user.email,
        fullName: user.full_name,
        isAdmin: user.is_admin,
      })),
    })
  } catch (error) {
    console.error("Error in check-user API:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
