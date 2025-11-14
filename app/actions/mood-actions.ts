"use server"
import { cookies } from "next/headers"
import { createServerActionClient } from "@supabase/auth-helpers-nextjs"

export async function saveMoodScores(
  userId: string,
  positiveScore: number,
  negativeScore: number,
  positiveDetails?: Record<string, number>,
  negativeDetails?: Record<string, number>,
) {
  try {
    const supabase = createServerActionClient({ cookies })

    const { data, error } = await supabase
      .from("user_moods")
      .insert({
        user_id: userId,
        positive_score: positiveScore,
        negative_score: negativeScore,
        positive_details: positiveDetails || null,
        negative_details: negativeDetails || null,
      })
      .select()

    if (error) {
      console.error("Error saving mood scores:", error)
      throw new Error("Failed to save mood scores")
    }

    return { success: true, moodId: data?.[0]?.mood_id }
  } catch (error) {
    console.error("Error in saveMoodScores:", error)
    throw new Error("Failed to save mood scores")
  }
}

export async function getLatestMoodScores(userId: string) {
  try {
    const supabase = createServerActionClient({ cookies })

    const { data, error } = await supabase
      .from("user_moods")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        // No mood found, not an error
        return null
      }
      console.error("Error fetching latest mood scores:", error)
      throw new Error("Failed to fetch latest mood scores")
    }

    return data
  } catch (error) {
    console.error("Error in getLatestMoodScores:", error)
    return null
  }
}

export async function getMoodHistory(userId: string, limit = 10) {
  try {
    const supabase = createServerActionClient({ cookies })

    const { data, error } = await supabase
      .from("user_moods")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit)

    if (error) {
      console.error("Error fetching mood history:", error)
      throw new Error("Failed to fetch mood history")
    }

    return data || []
  } catch (error) {
    console.error("Error in getMoodHistory:", error)
    return []
  }
}
