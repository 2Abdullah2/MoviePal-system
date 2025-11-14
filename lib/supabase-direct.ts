import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a Supabase client for direct database access (server-side only)
export function getDirectSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Missing Supabase environment variables for direct client")
    throw new Error("Missing Supabase environment variables")
  }

  try {
    return createClient<Database>(supabaseUrl, supabaseServiceKey)
  } catch (error) {
    console.error("Error creating Supabase direct client:", error)
    throw error
  }
}
