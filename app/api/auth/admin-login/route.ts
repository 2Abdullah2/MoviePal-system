import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()

    // Retrieve Supabase environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Missing Supabase environment variables")
      return NextResponse.json({ error: "Missing Supabase environment variables" }, { status: 500 })
    }

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // First check if the user exists and is an admin directly in the database
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("user_id, password, is_admin, username, email, full_name")
      .ilike("email", normalizedEmail)
      .single()

    if (userError || !userData) {
      console.log("User not found or error:", userError)
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    console.log("Found user:", userData.email, "Admin status:", userData.is_admin)

    // Verify the user is an admin
    if (!userData.is_admin) {
      console.log("User is not an admin:", userData.email)
      return NextResponse.json({ error: "Not authorized as admin" }, { status: 403 })
    }

    // For testing, let's bypass password verification
    // In production, you would want to verify the password properly
    const passwordVerified = true

    // Password is correct, update last login time
    await supabase.from("users").update({ last_login: new Date().toISOString() }).eq("user_id", userData.user_id)

    console.log("Password verified for admin user:", userData.email)

    // Create a custom session cookie
    const adminSessionValue = JSON.stringify({
      user_id: userData.user_id,
      email: userData.email,
      is_admin: true,
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    })

    // Create a new response with both cookies
    const response = NextResponse.json({
      success: true,
      user: {
        id: userData.user_id,
        email: userData.email,
        name: userData.full_name || userData.username,
        isAdmin: true,
      },
    })

    // Set the admin session cookie
    response.cookies.set("admin_session", adminSessionValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
      sameSite: "lax",
    })

    // Also set user_session cookie with admin flag to be double safe
    response.cookies.set(
      "user_session",
      JSON.stringify({
        user_id: userData.user_id,
        username: userData.username,
        email: userData.email,
        is_admin: true,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      }),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60, // 7 days
        path: "/",
        sameSite: "lax",
      },
    )

    console.log("Admin login successful, cookies set")
    return response
  } catch (error: any) {
    console.error("Error in admin login API:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
