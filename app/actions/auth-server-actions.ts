"use server"

import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a Supabase client for server actions
function createServerActionClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
  })
}

export async function getServerSession() {
  try {
    // For server actions, we'll use the service role key to check if a user exists
    // This is a workaround since we can't use cookies in server actions
    const supabase = createServerActionClient()

    // This is just a placeholder - in a real app, you'd need to pass the user ID
    // from the client to the server action
    return { user: null }
  } catch (error) {
    console.error("Error getting server session:", error)
    return { user: null }
  }
}

export async function getUserProfile(userId: string) {
  if (!userId) {
    return { user: null }
  }

  try {
    const supabase = createServerActionClient()

    const { data, error } = await supabase.from("users").select("*").eq("user_id", userId).single()

    if (error || !data) {
      return { user: null }
    }

    return {
      user: {
        id: userId,
        email: data.email,
        name: data.name,
        avatar_url: data.avatar_url,
        is_admin: data.is_admin,
      },
    }
  } catch (error) {
    console.error("Error getting user profile:", error)
    return { user: null }
  }
}

export async function isUserAdmin(userId: string) {
  if (!userId) {
    return { isAdmin: false }
  }

  try {
    const supabase = createServerActionClient()

    const { data, error } = await supabase.from("users").select("is_admin").eq("user_id", userId).single()

    if (error || !data) {
      return { isAdmin: false }
    }

    return { isAdmin: data.is_admin === true }
  } catch (error) {
    console.error("Error checking admin status:", error)
    return { isAdmin: false }
  }
}
