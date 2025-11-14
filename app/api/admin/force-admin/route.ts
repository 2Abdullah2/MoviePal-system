import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function POST(request: Request) {
  try {
    const supabase = getSupabaseServerClient()
    const requestData = await request.json()
    const { userId } = requestData

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    // Get the current session
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: "No active session" }, { status: 401 })
    }

    // Check if the current user is an admin
    const { data: currentUserData, error: currentUserError } = await supabase
      .from("users")
      .select("is_admin")
      .eq("user_id", session.user.id)
      .single()

    if (currentUserError || !currentUserData?.is_admin) {
      return NextResponse.json({ error: "Not authorized to perform this action" }, { status: 403 })
    }

    // Get the target user's information
    const { data: targetUserData, error: targetUserError } = await supabase
      .from("users")
      .select("email, username")
      .eq("user_id", userId)
      .single()

    if (targetUserError) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Update the user to be an admin
    const { error: updateError } = await supabase.from("users").update({ is_admin: true }).eq("user_id", userId)

    if (updateError) {
      return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
    }

    // Create an admin session cookie
    const adminSession = {
      user_id: userId,
      email: targetUserData.email,
      username: targetUserData.username,
      is_admin: true,
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    }

    // Set the admin session cookie
    const response = NextResponse.json({
      success: true,
      message: "User has been granted admin access",
      user: {
        id: userId,
        email: targetUserData.email,
        username: targetUserData.username,
      },
    })

    response.cookies.set("admin_session", JSON.stringify(adminSession), {
      httpOnly: true,
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      secure: process.env.NODE_ENV === "production",
    })

    return response
  } catch (error) {
    console.error("Error in force-admin API:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
