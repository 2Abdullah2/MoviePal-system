import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a Supabase client for server utils
export function createServerUtilsClient() {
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

export async function getUserById(userId: string) {
  if (!userId) {
    return null
  }

  try {
    const supabase = createServerUtilsClient()

    const { data, error } = await supabase.from("users").select("*").eq("user_id", userId).single()

    if (error || !data) {
      return null
    }

    return {
      id: userId,
      email: data.email,
      name: data.name,
      avatar_url: data.avatar_url,
      is_admin: data.is_admin,
    }
  } catch (error) {
    console.error("Error getting user by ID:", error)
    return null
  }
}

export async function checkUserIsAdmin(userId: string) {
  if (!userId) {
    return false
  }

  try {
    const supabase = createServerUtilsClient()

    const { data, error } = await supabase.from("users").select("is_admin").eq("user_id", userId).single()

    if (error || !data) {
      return false
    }

    return data.is_admin === true
  } catch (error) {
    console.error("Error checking admin status:", error)
    return false
  }
}
