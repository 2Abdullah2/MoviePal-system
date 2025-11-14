import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    // Initialize Supabase client directly
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase credentials")
      return NextResponse.json({ error: "Database configuration error" }, { status: 500 })
    }

    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get a sample movie to check the schema
    const { data: sampleMovie, error: movieError } = await supabase.from("movies").select("*").limit(1).single()

    if (movieError) {
      console.error("Error fetching sample movie:", movieError)
      return NextResponse.json({ error: "Failed to fetch sample movie", details: movieError.message }, { status: 500 })
    }

    // Get table information
    const { data: tableInfo, error: tableError } = await supabase.rpc("get_table_info", { table_name: "movies" })

    if (tableError) {
      console.error("Error fetching table info:", tableError)
      return NextResponse.json(
        {
          error: "Failed to fetch table info",
          details: tableError.message,
          sampleMovie,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      sampleMovie,
      tableInfo: tableInfo || "No table info available",
    })
  } catch (error) {
    console.error("Error in debug schema API:", error)
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
