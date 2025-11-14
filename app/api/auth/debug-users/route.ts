import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function GET() {
  try {
    const supabase = getSupabaseServerClient()

    // Get all users (limit to 10 for safety)
    const { data: users, error } = await supabase.from("users").select("user_id, email, username, is_admin").limit(10)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get table structure
    const { data: tableInfo, error: tableError } = await supabase.rpc("get_table_info", { table_name: "users" })

    if (tableError) {
      console.error("Error getting table info:", tableError)
    }

    return NextResponse.json({
      users: users.map((user) => ({
        id: user.user_id,
        email: user.email,
        username: user.username,
        isAdmin: user.is_admin,
      })),
      tableStructure: tableInfo || "Table structure not available",
    })
  } catch (error: any) {
    console.error("Error in debug-users API:", error)
    return NextResponse.json({ error: error.message || "An error occurred" }, { status: 500 })
  }
}
