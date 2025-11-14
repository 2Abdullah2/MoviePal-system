import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a Supabase client for server-side authentication
export function createServerAuthClient() {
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

// Get user by ID
export async function getUserById(userId: string) {
  const supabase = createServerAuthClient()

  const { data, error } = await supabase.from("users").select("*").eq("user_id", userId).single()

  if (error) {
    console.error("Error fetching user:", error)
    return null
  }

  return data
}

// Improve the isAdmin function with better error handling
export async function isAdmin() {
  try {
    const supabase = createClient()
    if (!supabase) {
      console.error("Failed to create Supabase client in isAdmin check")
      return false
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("Error getting session in isAdmin check:", sessionError)
      return false
    }

    if (!session?.user?.id) {
      return false
    }

    const { data, error } = await supabase.from("users").select("is_admin").eq("user_id", session.user.id).single()

    if (error) {
      console.error("Error checking admin status:", error)
      return false
    }

    return data?.is_admin === true
  } catch (error) {
    console.error("Unhandled error in isAdmin check:", error)
    return false
  }
}

// Get user from request
export async function getUserFromRequest(request: Request) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null
    }

    const token = authHeader.split(" ")[1]
    if (!token) {
      return null
    }

    const supabase = createServerAuthClient()
    const { data, error } = await supabase.auth.getUser(token)

    if (error || !data.user) {
      console.error("Error getting user from token:", error)
      return null
    }

    const userId = data.user.id
    return await getUserById(userId)
  } catch (error) {
    console.error("Error in getUserFromRequest:", error)
    return null
  }
}
