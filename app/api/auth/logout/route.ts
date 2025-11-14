import { NextResponse } from "next/server"

export async function POST() {
  try {
    // Create a response that clears the cookies
    const response = NextResponse.json({ success: true })

    // Clear the cookies
    response.cookies.set("user_session", "", {
      expires: new Date(0),
      path: "/",
    })

    response.cookies.set("admin_session", "", {
      expires: new Date(0),
      path: "/",
    })

    return response
  } catch (error) {
    console.error("Error during logout:", error)
    return NextResponse.json({ success: false, error: "An error occurred during logout" })
  }
}
