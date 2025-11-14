import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET() {
  try {
    // Get all cookies
    const allCookies = cookies().getAll()

    return NextResponse.json({
      cookies: allCookies,
    })
  } catch (error) {
    console.error("Error:", error)
    return NextResponse.json({ error: "An error occurred" }, { status: 500 })
  }
}
