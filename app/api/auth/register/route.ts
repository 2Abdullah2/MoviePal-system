import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase"
import crypto from "crypto"

export async function POST(request: Request) {
  try {
    const { username, email, full_name, password } = await request.json()

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()

    // Validate password
    if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long and include lowercase, uppercase letters, and numbers" },
        { status: 400 },
      )
    }

    // Use getSupabaseServerClient instead of createServerComponentClient
    const supabase = getSupabaseServerClient()

    // Check if username already exists
    const { data: existingUsername, error: usernameError } = await supabase
      .from("users")
      .select("user_id")
      .eq("username", username)
      .single()

    if (usernameError && usernameError.code !== "PGRST116") {
      console.error("Error checking existing username:", usernameError)
      return NextResponse.json({ error: "Database error while checking username" }, { status: 500 })
    }

    if (existingUsername) {
      return NextResponse.json({ error: "Username already exists" }, { status: 400 })
    }

    // Check if email already exists
    const { data: existingEmail, error: emailError } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", normalizedEmail)
      .single()

    if (emailError && emailError.code !== "PGRST116") {
      console.error("Error checking existing email:", emailError)
      return NextResponse.json({ error: "Database error while checking email" }, { status: 500 })
    }

    if (existingEmail) {
      return NextResponse.json({ error: "Email already exists" }, { status: 400 })
    }

    // Generate a UUID for the user
    const userId = crypto.randomUUID()

    // Create a hash of the password
    const salt = crypto.randomBytes(16).toString("hex")
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex")
    const hashedPassword = `${salt}:${hash}`

    // Insert the user directly into the users table with the hashed password
    const { error: insertError } = await supabase.from("users").insert({
      user_id: userId,
      username: username,
      email: normalizedEmail,
      full_name: full_name,
      is_admin: false,
      password: hashedPassword,
      last_login: new Date().toISOString(),
    })

    if (insertError) {
      console.error("Error creating user profile:", insertError)
      return NextResponse.json({ error: "Failed to create user profile. Please try again." }, { status: 500 })
    }

    // Skip Supabase Auth and just use our custom authentication
    return NextResponse.json({ success: true, redirectUrl: "/login?registered=true" })
  } catch (error: any) {
    console.error("Error in register API:", error)
    return NextResponse.json({ error: error.message || "An unexpected error occurred" }, { status: 500 })
  }
}
