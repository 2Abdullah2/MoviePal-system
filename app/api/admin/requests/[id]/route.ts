import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Create a Supabase client with the service role key for admin operations
function getAdminSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
  })
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const requestId = params.id
    const { status } = await request.json()

    // Validate status
    if (!["approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status. Must be 'approved' or 'rejected'." }, { status: 400 })
    }

    // Use the admin client directly without auth checks for now
    const supabase = getAdminSupabaseClient()

    // Update request status
    const { data, error } = await supabase
      .from("movie_requests")
      .update({ status })
      .eq("request_id", requestId)
      .select()
      .single()

    if (error) {
      console.error("Error updating request:", error)
      return NextResponse.json({ error: `Failed to update request: ${error.message}` }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in PUT handler:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
