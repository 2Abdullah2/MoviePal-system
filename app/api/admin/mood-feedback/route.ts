import { type NextRequest, NextResponse } from "next/server"

// This is a placeholder API route that will redirect to the client-side implementation
export async function GET(request: NextRequest) {
  return NextResponse.json({ message: "This API is not in use. Using client-side Supabase queries instead." })
}

export async function PUT(request: NextRequest) {
  return NextResponse.json({ message: "This API is not in use. Using client-side Supabase queries instead." })
}
