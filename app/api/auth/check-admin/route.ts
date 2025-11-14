import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET() {
  try {
    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    const { data, error } = await supabase.auth.getUser()

    if (error || !data.user) {
      return NextResponse.json({ isAdmin: false })
    }

    // Check if user is admin
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("is_admin")
      .eq("user_id", data.user.id)
      .single()

    if (userError) {
      console.error("Error fetching user data:", userError)
      return NextResponse.json({ isAdmin: false })
    }

    return NextResponse.json({ isAdmin: userData?.is_admin === true })
  } catch (error) {
    console.error("Error in check-admin API:", error)
    return NextResponse.json({ isAdmin: false })
  }
}
