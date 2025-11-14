"use client"

import { useState } from "react"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { useUser } from "@/contexts/user-context"

export default function DebugAdminPage() {
  const { user, isAdmin } = useUser()
  const [checkResult, setCheckResult] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const checkAdminStatus = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/check-admin")
      const data = await response.json()
      setCheckResult(data)
    } catch (error) {
      console.error("Error checking admin status:", error)
      toast({
        title: "Error",
        description: "Failed to check admin status",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Admin Debug Tool</h1>

        <Card className="bg-black/60 border-gray-800 mb-6">
          <CardHeader>
            <CardTitle className="text-white">Current Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p>
                <strong>User Context:</strong> {user ? `Logged in as ${user.email}` : "Not logged in"}
              </p>
              <p>
                <strong>Admin Status in Context:</strong> {isAdmin ? "Admin" : "Not Admin"}
              </p>
              <Button onClick={checkAdminStatus} disabled={isLoading}>
                {isLoading ? "Checking..." : "Check Admin Status"}
              </Button>
            </div>

            {checkResult && (
              <div className="mt-6 p-4 bg-gray-800/50 border border-gray-700 rounded-lg">
                <h3 className="text-lg font-medium mb-4">Admin Status Check Results:</h3>
                <pre className="text-xs whitespace-pre-wrap overflow-auto max-h-96 p-4 bg-black/30 rounded-lg">
                  {JSON.stringify(checkResult, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/60 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white">Admin Access Links</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p>Use these links to test admin access:</p>
              <ul className="list-disc list-inside space-y-1 text-blue-400">
                <li>
                  <a href="/admin" className="hover:underline">
                    Admin Dashboard
                  </a>
                </li>
                <li>
                  <a href="/admin/users" className="hover:underline">
                    Admin Users
                  </a>
                </li>
                <li>
                  <a href="/admin/analytics" className="hover:underline">
                    Admin Analytics
                  </a>
                </li>
                <li>
                  <a href="/admin/settings" className="hover:underline">
                    Admin Settings
                  </a>
                </li>
                <li>
                  <a href="/admin-login" className="hover:underline">
                    Admin Login Page
                  </a>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
