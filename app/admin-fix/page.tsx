"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useUser } from "@/contexts/user-context"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

export default function AdminFixPage() {
  const { user } = useUser()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [dbStatus, setDbStatus] = useState<any>(null)
  const supabase = createClientComponentClient()

  useEffect(() => {
    async function checkAdminStatus() {
      if (!user) return

      try {
        const { data, error } = await supabase.from("users").select("is_admin").eq("user_id", user.id).single()

        if (error) {
          console.error("Error checking admin status:", error)
          return
        }

        setDbStatus(data)
      } catch (err) {
        console.error("Error:", err)
      }
    }

    checkAdminStatus()
  }, [user, supabase])

  async function fixAdminAccess() {
    if (!user) {
      setError("You must be logged in")
      return
    }

    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      // First, ensure the user is an admin in the database
      if (!dbStatus?.is_admin) {
        const { error: updateError } = await supabase.from("users").update({ is_admin: true }).eq("user_id", user.id)

        if (updateError) {
          throw new Error(`Failed to update admin status: ${updateError.message}`)
        }
      }

      // Create admin session cookie
      const adminSession = {
        user_id: user.id,
        email: user.email,
        is_admin: true,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      }

      document.cookie = `admin_session=${encodeURIComponent(JSON.stringify(adminSession))}; path=/; max-age=${
        7 * 24 * 60 * 60
      }; SameSite=Lax`

      // Also set user_session with admin flag
      const userSession = {
        user_id: user.id,
        email: user.email,
        is_admin: true,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      }

      document.cookie = `user_session=${encodeURIComponent(JSON.stringify(userSession))}; path=/; max-age=${
        7 * 24 * 60 * 60
      }; SameSite=Lax`

      setSuccess("Admin access has been fixed. You should now be able to access the admin dashboard.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-black/60 border-gray-800">
        <CardHeader>
          <CardTitle>Fix Admin Access</CardTitle>
          <CardDescription>This tool will fix issues with admin access</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!user ? (
            <Alert>
              <AlertDescription>You must be logged in to use this tool</AlertDescription>
            </Alert>
          ) : (
            <>
              <div className="space-y-2">
                <p>
                  <strong>User:</strong> {user.email}
                </p>
                <p>
                  <strong>Admin in Database:</strong>{" "}
                  {dbStatus === null ? "Checking..." : dbStatus.is_admin ? "Yes" : "No"}
                </p>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert>
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Button
                  onClick={fixAdminAccess}
                  className="w-full bg-primary hover:bg-primary/90"
                  disabled={isLoading || !dbStatus?.is_admin}
                >
                  {isLoading ? "Processing..." : "Fix Admin Access"}
                </Button>

                <Button onClick={() => (window.location.href = "/admin")} className="w-full" variant="outline">
                  Try Admin Dashboard
                </Button>
              </div>

              {!dbStatus?.is_admin && (
                <Alert>
                  <AlertDescription>
                    Your account is not marked as an admin in the database. Please contact a system administrator to
                    grant you admin privileges.
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
