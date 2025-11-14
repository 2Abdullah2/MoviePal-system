import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const email = url.searchParams.get("email")
    const username = url.searchParams.get("username")

    if (!email) {
      return NextResponse.json({ error: "Email parameter is required" }, { status: 400 })
    }

    const supabase = getSupabaseServerClient()

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()

    // Find users with this email
    const { data: users, error: userError } = await supabase
      .from("users")
      .select("user_id, username, email, full_name, is_admin")
      .ilike("email", normalizedEmail)

    if (userError) {
      return NextResponse.json(
        {
          error: "Error querying users",
          details: userError.message,
        },
        { status: 500 },
      )
    }

    // If username is provided, check for matches
    let matchingUser = null
    if (username && users && users.length > 0) {
      matchingUser = users.find(
        (user) => user.username && user.username.toLowerCase().trim() === username.toLowerCase().trim(),
      )
    }

    return NextResponse.json({
      usersFound: users.length,
      users: users.map((user) => ({
        id: user.user_id,
        username: user.username,
        email: user.email,
        fullName: user.full_name,
        isAdmin: user.is_admin,
        usernameLength: user.username ? user.username.length : 0,
        usernameChars: user.username ? Array.from(user.username).map((c) => c.charCodeAt(0)) : [],
        isMatch: matchingUser && user.user_id === matchingUser.user_id,
      })),
      matchFound: !!matchingUser,
      matchingUser: matchingUser
        ? {
            id: matchingUser.user_id,
            username: matchingUser.username,
            email: matchingUser.email,
          }
        : null,
      inputEmail: email,
      inputUsername: username,
      inputUsernameChars: username ? Array.from(username).map((c) => c.charCodeAt(0)) : [],
    })
  } catch (error) {
    console.error("Error in check-user-direct API:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
