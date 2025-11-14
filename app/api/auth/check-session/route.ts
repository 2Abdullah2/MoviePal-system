import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"
import { cookies } from "next/headers"

export async function GET() {
  try {
    // Get the cookie from the request
    const cookieStore = cookies()
    const userSessionCookie = cookieStore.get("user_session")?.value

    if (!userSessionCookie) {
      return NextResponse.json({ user: null })
    }

    try {
      const session = JSON.parse(decodeURIComponent(userSessionCookie))

      if (new Date(session.expires) < new Date()) {
        return NextResponse.json({ user: null })
      }

      // Create a Supabase client
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

      if (!supabaseUrl || !supabaseServiceKey) {
        throw new Error("Missing Supabase environment variables")
      }

      const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

      // Verify the user exists in the database
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("user_id, email, username, full_name, is_admin")
        .eq("user_id", session.user_id)
        .single()

      if (userError || !userData) {
        return NextResponse.json({ user: null })
      }

      return NextResponse.json({
        user: {
          id: userData.user_id,
          email: userData.email,
          name: userData.full_name || userData.username,
          isAdmin: userData.is_admin,
        },
      })
    } catch (error) {
      console.error("Error parsing session cookie:", error)
      return NextResponse.json({ user: null })
    }
  } catch (error) {
    console.error("Error checking session:", error)
    return NextResponse.json({ user: null })
  }
}
