// Client-only Supabase utilities
export async function checkSession() {
  try {
    const response = await fetch("/api/auth/check-session")
    const data = await response.json()
    return data
  } catch (error) {
    console.error("Error checking session:", error)
    return { user: null }
  }
}

export async function signInWithEmail(email: string, password: string) {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()

    if (!response.ok) {
      return { success: false, error: data.error || "Login failed" }
    }

    return data
  } catch (error) {
    console.error("Login error:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}

export async function signOut() {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
    })
    return { success: true }
  } catch (error) {
    console.error("Error during logout:", error)
    return { success: false, error: "An unexpected error occurred" }
  }
}
