// This file should only be imported in server components
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a version of getSupabaseServerClient that doesn't use cookies or auth-helpers-nextjs
export function getSupabaseServerClient() {
  if (typeof window !== "undefined") {
    throw new Error("getSupabaseServerClient should only be called on the server")
  }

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

export { createClient } from "@supabase/supabase-js"
