import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase-server"

export async function POST(request: Request) {
  try {
    const { sql } = await request.json()

    if (!sql) {
      return NextResponse.json({ error: "SQL query is required" }, { status: 400 })
    }

    // Only allow certain safe operations
    const lowerSql = sql.toLowerCase()
    if (
      !lowerSql.includes("update_random_affects") &&
      !lowerSql.includes("get_affect_stats") &&
      !lowerSql.startsWith("select")
    ) {
      return NextResponse.json({ error: "Only select queries and specific functions are allowed" }, { status: 403 })
    }

    const supabase = getSupabaseServerClient()

    // Execute the SQL
    const { data, error } = await supabase.rpc("execute_sql", { query: sql })

    if (error) {
      console.error("Error executing SQL:", error)

      // Try direct query if the function doesn't exist
      if (error.message.includes("function execute_sql() does not exist")) {
        // Only allow SELECT queries for direct execution
        if (!lowerSql.startsWith("select")) {
          return NextResponse.json({ error: "Only SELECT queries are allowed for direct execution" }, { status: 403 })
        }

        const { data: directData, error: directError } = await supabase.rpc("query", { sql_query: sql })

        if (directError) {
          // Last resort - try raw query if supported
          try {
            const { data: rawData, error: rawError } = await supabase.from("_raw_query").select("*").eq("query", sql)

            if (rawError) {
              return NextResponse.json({ error: rawError.message }, { status: 500 })
            }

            return NextResponse.json({ success: true, data: rawData })
          } catch (e) {
            return NextResponse.json({ error: directError.message }, { status: 500 })
          }
        }

        return NextResponse.json({ success: true, data: directData })
      }

      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("Error in execute SQL API:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
