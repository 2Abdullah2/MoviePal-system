import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"
import bcrypt from "bcryptjs"

export async function GET() {
  try {
    const supabase = getSupabaseServerClient()

    // Test user credentials
    const testEmail = "test@example.com"
    const testPassword = "password123"
    const testUsername = "testuser"

    // Check if user already exists
    const { data: existingUser } = await supabase.from("users").select("user_id").eq("email", testEmail).single()

    if (existingUser) {
      // User exists, update password
      const hashedPassword = await bcrypt.hash(testPassword, 10)

      await supabase
        .from("users")
        .update({
          password: hashedPassword,
          last_login: new Date().toISOString(),
        })
        .eq("email", testEmail)

      return NextResponse.json({
        success: true,
        message: "Test user updated",
        credentials: { email: testEmail, password: testPassword },
      })
    }

    // Create new test user
    const hashedPassword = await bcrypt.hash(testPassword, 10)
    const userId = crypto.randomUUID()

    const { error: insertError } = await supabase.from("users").insert({
      user_id: userId,
      email: testEmail,
      username: testUsername,
      full_name: "Test User",
      password: hashedPassword,
      is_admin: true,
      join_date: new Date().toISOString(),
      last_login: new Date().toISOString(),
    })

    if (insertError) {
      throw new Error(`Failed to create test user: ${insertError.message}`)
    }

    return NextResponse.json({
      success: true,
      message: "Test user created",
      credentials: { email: testEmail, password: testPassword },
    })
  } catch (error) {
    console.error("Error creating test user:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
