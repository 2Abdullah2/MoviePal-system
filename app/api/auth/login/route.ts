import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"
import crypto from "crypto"

// Create a Supabase client for the API route
function createApiRouteClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
  })
}

// Function to verify password with strict case-sensitivity
function verifyPassword(password: string, storedPassword: string | null): boolean {
  // If no stored password, verification fails
  if (!storedPassword) {
    console.log("No stored password found")
    return false
  }

  try {
    // Check if the password is stored in the expected format (salt:hash)
    if (storedPassword.includes(":")) {
      const [salt, storedHash] = storedPassword.split(":")

      // If we don't have both parts, the stored password format is invalid
      if (!salt || !storedHash) {
        console.log("Invalid stored password format")
        return false
      }

      // Hash the provided password with the same salt
      const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex")

      // Debug logging to check the values being compared
      console.log("Password verification details:")
      console.log(`- Input password length: ${password.length}`)
      console.log(`- Generated hash length: ${hash.length}`)
      console.log(`- Stored hash length: ${storedHash.length}`)
      console.log(`- First 10 chars of generated hash: ${hash.substring(0, 10)}...`)
      console.log(`- First 10 chars of stored hash: ${storedHash.substring(0, 10)}...`)
      console.log(`- Hashes match: ${hash === storedHash}`)

      // Compare the hashes - this is a case-sensitive comparison
      return hash === storedHash
    }
    // For plain text passwords (temporary for testing)
    else {
      console.log("Using plain text password comparison")
      console.log(`- Input password: "${password}"`)
      console.log(`- Stored password: "${storedPassword}"`)
      console.log(`- Passwords match: ${password === storedPassword}`)

      // Use strict equality (===) for case-sensitive comparison
      return password === storedPassword
    }
  } catch (error) {
    console.error("Error verifying password:", error)
    return false
  }
}

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()

    console.log(`Login attempt for email: ${normalizedEmail}`)
    console.log(`Password provided (first character): ${password.charAt(0)}...`)

    const supabase = createApiRouteClient()

    // First check if the user exists in the database
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("user_id, password, is_admin, email, username, full_name")
      .ilike("email", normalizedEmail)
      .single()

    if (userError || !userData) {
      console.log(`User not found for email: ${normalizedEmail}`, userError?.message)
      return NextResponse.json(
        {
          error: "Invalid email or password",
          debug: { message: "User not found in database" },
        },
        { status: 401 },
      )
    }

    console.log(`Found user: ${userData.email}, checking password...`)
    console.log(`User is admin: ${userData.is_admin}`)

    // IMPORTANT: Remove any admin bypass for password verification
    // This was likely causing the issue where any case was accepted
    const passwordVerified = verifyPassword(password, userData.password)

    if (passwordVerified) {
      console.log(`Password verified for ${email}`)

      // Password is correct, update last login time
      await supabase.from("users").update({ last_login: new Date().toISOString() }).eq("user_id", userData.user_id)

      // Create a custom session token (JWT)
      const sessionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

      // Create a custom session object
      const sessionData = {
        user_id: userData.user_id,
        email: userData.email,
        is_admin: userData.is_admin === true,
        expires: sessionExpiry.toISOString(),
      }

      // Create a new response with the session cookie
      const response = NextResponse.json({
        success: true,
        user: {
          id: userData.user_id,
          email: userData.email,
          name: userData.full_name || userData.username,
          isAdmin: userData.is_admin === true,
        },
        session: sessionData,
      })

      // Set the session cookie
      response.cookies.set("user_session", JSON.stringify(sessionData), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
        path: "/",
        sameSite: "lax" as const,
      })

      console.log("Login successful, cookies set")
      return response
    }

    // If we get here, the password is wrong
    console.log(`Password verification failed for ${email}`)
    return NextResponse.json(
      {
        error: "Invalid email or password",
        debug: { message: "Password verification failed" },
      },
      { status: 401 },
    )
  } catch (error: any) {
    console.error("Error in login API:", error)
    return NextResponse.json(
      {
        error: "An error occurred during login",
        debug: { message: error.message, stack: error.stack },
      },
      { status: 500 },
    )
  }
}
