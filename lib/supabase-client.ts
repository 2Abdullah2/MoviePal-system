// Client-safe Supabase client
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Singleton pattern to avoid multiple instances
let supabaseClient: ReturnType<typeof createClient<Database>> | null = null

// For client components, use createClient directly
export function getSupabaseBrowserClient() {
  if (supabaseClient) {
    return supabaseClient
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn("Supabase environment variables are missing in browser client.")

      // Return a mock client for development
      return createMockClient()
    }

    supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        flowType: "pkce",
        storage: {
          getItem: (key) => {
            if (typeof window !== "undefined") {
              return window.localStorage.getItem(key)
            }
            return null
          },
          setItem: (key, value) => {
            if (typeof window !== "undefined") {
              window.localStorage.setItem(key, value)
            }
          },
          removeItem: (key) => {
            if (typeof window !== "undefined") {
              window.localStorage.removeItem(key)
            }
          },
        },
      },
    })

    return supabaseClient
  } catch (error) {
    console.error("Error initializing Supabase browser client:", error)

    // Return a mock client for development
    return createMockClient()
  }
}

// Create a mock client for development/error cases
function createMockClient() {
  return {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signOut: () => Promise.resolve({ error: null }),
      signInWithPassword: () => Promise.resolve({ data: { user: null }, error: new Error("Development mode") }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: null, error: new Error("Development mode") }),
        }),
        order: () => ({
          limit: () => Promise.resolve({ data: null, error: new Error("Development mode") }),
        }),
      }),
      update: () => ({
        eq: () => Promise.resolve({ error: null }),
      }),
      insert: () => ({
        select: () => ({
          single: () => Promise.resolve({ data: null, error: new Error("Development mode") }),
        }),
      }),
      delete: () => ({
        eq: () => Promise.resolve({ error: null }),
      }),
    }),
  } as unknown as ReturnType<typeof createClient<Database>>
}

// For pages directory - doesn't use next/headers
export function getSupabaseClient() {
  return getSupabaseBrowserClient()
}
