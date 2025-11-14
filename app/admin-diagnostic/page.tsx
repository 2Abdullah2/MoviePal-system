"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CheckCircle, XCircle, AlertTriangle, Shield } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

export default function AdminDiagnosticPage() {
  const { user, isAdmin, isLoading } = useUser()
  const [diagnosticResults, setDiagnosticResults] = useState<any>(null)
  const [isRunningTests, setIsRunningTests] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClientComponentClient()

  async function runDiagnostics() {
    setIsRunningTests(true)
    setError(null)

    try {
      // Check authentication status
      const {
        data: { session },
      } = await supabase.auth.getSession()

      // Check admin status in database
      let dbAdminStatus = null
      let dbError = null

      if (session?.user) {
        try {
          const { data, error } = await supabase
            .from("users")
            .select("is_admin, email, username")
            .eq("user_id", session.user.id)
            .single()

          if (error) {
            dbError = error.message
          } else {
            dbAdminStatus = data
          }
        } catch (err) {
          dbError = String(err)
        }
      }

      // Check admin cookies and middleware
      const adminCheckResponse = await fetch("/api/auth/check-admin")
      const adminCheckData = await adminCheckResponse.json()

      // Compile results
      setDiagnosticResults({
        userContext: {
          isLoggedIn: !!user,
          userId: user?.id || null,
          email: user?.email || null,
          isAdminInContext: isAdmin,
        },
        supabaseAuth: {
          hasActiveSession: !!session,
          userId: session?.user?.id || null,
          email: session?.user?.email || null,
        },
        databaseCheck: {
          error: dbError,
          userData: dbAdminStatus,
        },
        cookiesAndMiddleware: adminCheckData,
      })
    } catch (err) {
      setError(String(err))
    } finally {
      setIsRunningTests(false)
    }
  }

  useEffect(() => {
    // Auto-run diagnostics when the page loads
    runDiagnostics()
  }, [])

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <Card className="max-w-4xl mx-auto bg-black/60 border-gray-800">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <CardTitle>Admin Access Diagnostic</CardTitle>
          </div>
          <CardDescription>This tool will help diagnose why you can't access the admin dashboard</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isRunningTests ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
              <span className="ml-3">Running diagnostics...</span>
            </div>
          ) : diagnosticResults ? (
            <div className="space-y-6">
              {/* Authentication Status */}
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Authentication Status</h3>
                <div className="bg-black/40 p-4 rounded-md">
                  <div className="flex items-center gap-2">
                    {diagnosticResults.userContext.isLoggedIn ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span>
                      {diagnosticResults.userContext.isLoggedIn
                        ? `Logged in as ${diagnosticResults.userContext.email}`
                        : "Not logged in"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    {diagnosticResults.supabaseAuth.hasActiveSession ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span>
                      {diagnosticResults.supabaseAuth.hasActiveSession
                        ? `Active Supabase session for ${diagnosticResults.supabaseAuth.email}`
                        : "No active Supabase session"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Admin Status */}
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Admin Status</h3>
                <div className="bg-black/40 p-4 rounded-md">
                  <div className="flex items-center gap-2">
                    {diagnosticResults.userContext.isAdminInContext ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span>
                      {diagnosticResults.userContext.isAdminInContext
                        ? "Admin status confirmed in user context"
                        : "Not an admin in user context"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    {diagnosticResults.databaseCheck.userData?.is_admin ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span>
                      {diagnosticResults.databaseCheck.error
                        ? `Database error: ${diagnosticResults.databaseCheck.error}`
                        : diagnosticResults.databaseCheck.userData?.is_admin
                          ? `Admin status confirmed in database for ${diagnosticResults.databaseCheck.userData.email || diagnosticResults.databaseCheck.userData.username}`
                          : "Not an admin in database"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Session Cookies */}
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Session Cookies</h3>
                <div className="bg-black/40 p-4 rounded-md">
                  <div className="flex items-center gap-2">
                    {diagnosticResults.cookiesAndMiddleware?.adminSessionCookie?.exists ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span>
                      {diagnosticResults.cookiesAndMiddleware?.adminSessionCookie?.exists
                        ? `Admin session cookie exists${
                            diagnosticResults.cookiesAndMiddleware?.adminSessionCookie?.valid
                              ? " and is valid"
                              : " but is invalid or expired"
                          }`
                        : "No admin session cookie"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    {diagnosticResults.cookiesAndMiddleware?.userSessionCookie?.exists ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span>
                      {diagnosticResults.cookiesAndMiddleware?.userSessionCookie?.exists
                        ? `User session cookie exists${
                            diagnosticResults.cookiesAndMiddleware?.userSessionCookie?.isAdmin
                              ? " with admin flag"
                              : " without admin flag"
                          }`
                        : "No user session cookie"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Diagnosis */}
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Diagnosis</h3>
                <div className="bg-black/40 p-4 rounded-md">
                  {!diagnosticResults.userContext.isLoggedIn ? (
                    <div className="text-yellow-400">
                      <AlertTriangle className="h-5 w-5 inline mr-2" />
                      <span>You are not logged in. Please log in first.</span>
                    </div>
                  ) : !diagnosticResults.databaseCheck.userData?.is_admin ? (
                    <div className="text-yellow-400">
                      <AlertTriangle className="h-5 w-5 inline mr-2" />
                      <span>Your account does not have admin privileges in the database.</span>
                    </div>
                  ) : !diagnosticResults.userContext.isAdminInContext ? (
                    <div className="text-yellow-400">
                      <AlertTriangle className="h-5 w-5 inline mr-2" />
                      <span>
                        Your account has admin privileges in the database, but the application doesn't recognize it. Try
                        logging out and logging back in as an admin.
                      </span>
                    </div>
                  ) : !diagnosticResults.cookiesAndMiddleware?.adminSessionCookie?.exists &&
                    !diagnosticResults.cookiesAndMiddleware?.userSessionCookie?.isAdmin ? (
                    <div className="text-yellow-400">
                      <AlertTriangle className="h-5 w-5 inline mr-2" />
                      <span>Admin session cookies are missing. Try logging in through the admin login page.</span>
                    </div>
                  ) : (
                    <div className="text-green-400">
                      <CheckCircle className="h-5 w-5 inline mr-2" />
                      <span>
                        All checks passed. You should be able to access the admin dashboard. If you're still having
                        issues, try clearing your browser cache and cookies, then log in again through the admin login
                        page.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-4 pt-4">
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={() => (window.location.href = "/admin-login")}
                    className="bg-primary hover:bg-primary/90"
                  >
                    Go to Admin Login
                  </Button>
                  <Button onClick={() => (window.location.href = "/admin")} className="bg-blue-600 hover:bg-blue-700">
                    Try Admin Dashboard
                  </Button>
                  <Button onClick={runDiagnostics} variant="outline">
                    Run Diagnostics Again
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
