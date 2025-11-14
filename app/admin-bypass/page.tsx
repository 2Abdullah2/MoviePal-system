"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useRouter } from "next/navigation"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

export default function AdminBypassPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClientComponentClient()

  async function handleBypass(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      // First sign in with Supabase
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) {
        throw new Error(`Authentication failed: ${signInError.message}`)
      }

      if (!signInData.user) {
        throw new Error("No user returned from authentication")
      }

      // Check if user is admin in database
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("is_admin")
        .eq("user_id", signInData.user.id)
        .single()

      if (userError) {
        throw new Error(`Failed to check admin status: ${userError.message}`)
      }

      if (!userData?.is_admin) {
        throw new Error("User is not an admin in the database")
      }

      // Create admin session cookie manually
      const adminSession = {
        user_id: signInData.user.id,
        email: signInData.user.email,
        is_admin: true,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      }

      document.cookie = `admin_session=${encodeURIComponent(JSON.stringify(adminSession))}; path=/; max-age=${
        7 * 24 * 60 * 60
      }; SameSite=Lax`

      setSuccess("Admin session created successfully. Redirecting to admin dashboard...")

      // Wait a moment before redirecting
      setTimeout(() => {
        router.push("/admin")
      }, 1500)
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
          <CardTitle>Admin Emergency Access</CardTitle>
          <CardDescription>Use this form to bypass normal admin authentication</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleBypass} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-black/30"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-black/30"
              />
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

            <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading}>
              {isLoading ? "Processing..." : "Create Admin Session"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
