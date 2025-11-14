import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const userId = params.id

  // Create a Supabase client
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    return NextResponse.json({ error: "Missing Supabase environment variables" }, { status: 500 })
  }

  const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)

  // Delete user
  const { error } = await supabase.from("users").delete().eq("user_id", userId)

  if (error) {
    console.error("Error deleting user:", error)
    return NextResponse.json({ error: `Failed to delete user: ${error.message}` }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
