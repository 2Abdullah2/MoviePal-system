import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET() {
  try {
    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    const { data, error } = await supabase.auth.getUser()

    if (error) {
      console.error("Error checking user:", error)
      return NextResponse.json({ user: null, error: error.message }, { status: 401 })
    }

    if (!data.user) {
      return NextResponse.json({ user: null })
    }

    // Check if user is admin
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("is_admin, username, full_name")
      .eq("user_id", data.user.id)
      .single()

    if (userError) {
      console.error("Error fetching user data:", userError)
      return NextResponse.json({ user: data.user, isAdmin: false })
    }

    return NextResponse.json({
      user: {
        ...data.user,
        username: userData?.username,
        fullName: userData?.full_name,
      },
      isAdmin: userData?.is_admin === true,
    })
  } catch (error: any) {
    console.error("Error in check-user API:", error)
    return NextResponse.json({ user: null, error: error.message }, { status: 500 })
  }
}
