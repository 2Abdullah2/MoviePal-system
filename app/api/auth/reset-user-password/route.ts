import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"
import crypto from "crypto"

export async function POST(request: Request) {
  try {
    const { email, newPassword } = await request.json()

    if (!email || !newPassword) {
      return NextResponse.json({ error: "Email and new password are required" }, { status: 400 })
    }

    // Validate password
    if (
      newPassword.length < 8 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long and include lowercase, uppercase letters, and numbers" },
        { status: 400 },
      )
    }

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Check if the user exists
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", email.toLowerCase().trim())
      .single()

    if (userError || !userData) {
      console.log("User not found for email:", email)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Create a hash of the new password
    const salt = crypto.randomBytes(16).toString("hex")
    const hash = crypto.pbkdf2Sync(newPassword, salt, 1000, 64, "sha512").toString("hex")
    const hashedPassword = `${salt}:${hash}`

    // Update the password in the users table
    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("user_id", userData.user_id)

    if (updateError) {
      console.error("Error updating password:", updateError)
      return NextResponse.json({ error: "Failed to update password" }, { status: 500 })
    }

    // Update the password in Supabase Auth
    const { error: authUpdateError } = await supabase.auth.admin.updateUserById(userData.user_id, {
      password: newPassword,
    })

    if (authUpdateError) {
      console.error("Error updating auth password:", authUpdateError)
      // Continue anyway since we've updated the password in our users table
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Error in reset password API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
