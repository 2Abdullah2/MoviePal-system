import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"
import type { Database } from "@/types/supabase"

export async function GET() {
  try {
    // Create a Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables")
    }

    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

    // Get the current session
    const cookieStore = cookies()
    const userSessionCookie = cookieStore.get("user_session")?.value

    if (!userSessionCookie) {
      return NextResponse.json({
        status: "unauthenticated",
        message: "No active session found",
      })
    }

    try {
      const session = JSON.parse(decodeURIComponent(userSessionCookie))

      // Get user data from the database
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("user_id", session.user_id)
        .single()

      if (userError) {
        return NextResponse.json({
          status: "error",
          message: "Error fetching user data",
          error: userError.message,
          session: {
            user: {
              id: session.user_id,
              email: session.email,
            },
          },
        })
      }

      // Return session and user data (excluding sensitive fields)
      const { password, ...safeUserData } = userData

      return NextResponse.json({
        status: "authenticated",
        session: {
          user: {
            id: session.user_id,
            email: session.email,
          },
        },
        userData: safeUserData,
      })
    } catch (error: any) {
      return NextResponse.json(
        {
          status: "error",
          message: "Error checking authentication",
          error: error.message,
        },
        { status: 500 },
      )
    }
  } catch (error: any) {
    return NextResponse.json(
      {
        status: "error",
        message: "Error checking authentication",
        error: error.message,
      },
      { status: 500 },
    )
  }
}
