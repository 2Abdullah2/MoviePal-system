import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"
import crypto from "crypto"

export async function GET() {
  // Only allow in development
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "This endpoint is only available in development" }, { status: 403 })
  }

  try {
    // Create a Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

    // Test user credentials
    const testEmail = "test@example.com"
    const testPassword = "password123"
    const testUsername = "testuser"

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", testEmail)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Error checking for existing user:", checkError)
      return NextResponse.json({ error: "Error checking for existing user" }, { status: 500 })
    }

    if (existingUser) {
      // User exists, update password
      const salt = crypto.randomBytes(16).toString("hex")
      const hash = crypto.pbkdf2Sync(testPassword, salt, 1000, 64, "sha512").toString("hex")
      const hashedPassword = `${salt}:${hash}`

      const { error: updateError } = await supabase
        .from("users")
        .update({
          password: hashedPassword,
          last_login: new Date().toISOString(),
        })
        .eq("user_id", existingUser.user_id)

      if (updateError) {
        console.error("Error updating test user:", updateError)
        return NextResponse.json({ error: "Error updating test user" }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: "Test user updated",
        credentials: { email: testEmail, username: testUsername, password: testPassword },
      })
    }

    // Create new test user
    const userId = crypto.randomUUID()
    const salt = crypto.randomBytes(16).toString("hex")
    const hash = crypto.pbkdf2Sync(testPassword, salt, 1000, 64, "sha512").toString("hex")
    const hashedPassword = `${salt}:${hash}`

    const { error: insertError } = await supabase.from("users").insert({
      user_id: userId,
      email: testEmail,
      username: testUsername,
      full_name: "Test User",
      password: hashedPassword,
      is_admin: false,
      join_date: new Date().toISOString(),
      last_login: new Date().toISOString(),
    })

    if (insertError) {
      console.error("Error creating test user:", insertError)
      return NextResponse.json({ error: "Error creating test user" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Test user created",
      credentials: { email: testEmail, username: testUsername, password: testPassword },
    })
  } catch (error) {
    console.error("Error in create-test-user API:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
