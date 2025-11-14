import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { getUserFromRequest } from "@/lib/auth-utils"

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const feedbackId = params.id
    if (!feedbackId) {
      return NextResponse.json({ error: "Missing feedback ID" }, { status: 400 })
    }

    const supabase = createClient()

    // First, verify that the feedback belongs to the user
    const { data: existingFeedback, error: fetchError } = await supabase
      .from("mood_feedback")
      .select("feedback_id, status")
      .eq("feedback_id", feedbackId)
      .eq("user_id", user.id)
      .single()

    if (fetchError || !existingFeedback) {
      return NextResponse.json(
        { error: "Feedback not found or you don't have permission to delete it" },
        { status: 404 },
      )
    }

    // Don't allow deletion of approved feedback
    if (existingFeedback.status === "approved") {
      return NextResponse.json({ error: "Cannot delete approved feedback" }, { status: 403 })
    }

    // Delete the feedback
    const { error: deleteError } = await supabase
      .from("mood_feedback")
      .delete()
      .eq("feedback_id", feedbackId)
      .eq("user_id", user.id)

    if (deleteError) {
      console.error("Error deleting mood feedback:", deleteError)
      return NextResponse.json({ error: "Failed to delete mood feedback" }, { status: 500 })
    }

    return NextResponse.json({
      message: "Mood feedback deleted successfully",
    })
  } catch (error) {
    console.error("Error in delete mood feedback API:", error)
    return NextResponse.json({ error: "Failed to process delete request" }, { status: 500 })
  }
}
