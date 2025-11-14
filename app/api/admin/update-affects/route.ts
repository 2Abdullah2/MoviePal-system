import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function POST() {
  try {
    const supabase = getSupabaseServerClient()

    // Try to use the update_random_affects function if it exists
    try {
      const { data, error } = await supabase.rpc("update_random_affects")

      if (error) {
        console.error("Error calling update_random_affects function:", error)
        throw error
      }

      return NextResponse.json({
        success: true,
        message: "Movie affect values have been updated using the database function",
        result: data,
      })
    } catch (functionError) {
      console.log("Function update_random_affects not available, using direct update")

      // Fallback to direct update if the function doesn't exist
      const { error: updateError } = await supabase
        .from("movies")
        .update({
          positive_affect: supabase.rpc("random_decimal", { min: 1, max: 5 }),
          negative_affect: supabase.rpc("random_decimal", { min: 1, max: 5 }),
        })
        .is("positive_affect", null)
        .is("negative_affect", null)

      if (updateError) {
        // If the random_decimal function doesn't exist, try one more approach
        if (updateError.message.includes("function random_decimal() does not exist")) {
          // Update with fixed values as last resort
          const { error: finalError } = await supabase
            .from("movies")
            .update({
              positive_affect: 2.5,
              negative_affect: 2.5,
            })
            .is("positive_affect", null)
            .is("negative_affect", null)

          if (finalError) {
            throw finalError
          }

          return NextResponse.json({
            success: true,
            message: "Movie affect values have been updated with default values",
            approach: "fixed-values",
          })
        }

        throw updateError
      }

      return NextResponse.json({
        success: true,
        message: "Movie affect values have been updated",
        approach: "direct-update",
      })
    }
  } catch (error) {
    console.error("Error updating movie affects:", error)
    return NextResponse.json(
      {
        error: "Failed to update movie affect values",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
