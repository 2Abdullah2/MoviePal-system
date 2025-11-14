import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"
import { generateStoryRecommendations } from "@/lib/models/story-model"

export async function POST(request: Request) {
  try {
    const { storyElements } = await request.json()

    if (!storyElements || typeof storyElements !== "object") {
      return NextResponse.json({ error: "Invalid story elements" }, { status: 400 })
    }

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Get recommendations based on story elements
    const recommendations = await generateStoryRecommendations(supabase, storyElements)

    return NextResponse.json({ recommendations })
  } catch (error) {
    console.error("Error in story recommendations API:", error)
    return NextResponse.json({ error: "Failed to generate recommendations" }, { status: 500 })
  }
}
