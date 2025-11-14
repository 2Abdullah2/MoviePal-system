"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, Loader2, Info, Bug, AlertCircle } from "lucide-react"
import { verifyUserCredentials, resetUserPassword } from "@/app/actions/auth-actions"
import { useUser } from "@/contexts/user-context"

interface ForgotPasswordFormProps {
  step: "verify" | "reset"
  setStep: (step: "verify" | "reset") => void
  email: string
  setEmail: (email: string) => void
  username: string
  setUsername: (username: string) => void
  password: string
  setPassword: (password: string) => void
  confirmPassword: string
  setConfirmPassword: (confirmPassword: string) => void
  userId: string | null
  setUserId: (userId: string | null) => void
  toast: any
  router: any
  fromProfile?: boolean
}

// Enable debug mode in development
const DEBUG_MODE = process.env.NODE_ENV === "development" || true

export default function ForgotPasswordForm({
  step,
  setStep,
  email,
  setEmail,
  username,
  setUsername,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  userId,
  setUserId,
  toast,
  router,
  fromProfile = false,
}: ForgotPasswordFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [debugInfo, setDebugInfo] = useState<any>(null)
  const [directCheckResult, setDirectCheckResult] = useState<any>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const { user, isLoading: isUserLoading } = useUser()

  // Local state for form values to ensure they're always available
  const [localEmail, setLocalEmail] = useState("")
  const [localUsername, setLocalUsername] = useState("")

  // Initialize local state with props or user context
  useEffect(() => {
    if (email) setLocalEmail(email)
    else if (user?.email) setLocalEmail(user.email)

    if (username) setLocalUsername(username)
    else if (user?.username) setLocalUsername(user.username)

    // Log the initialization
    console.log("Initializing local state:", {
      email: email || user?.email || "",
      username: username || user?.username || "",
    })
  }, [email, username, user])

  // Update parent state when local state changes
  useEffect(() => {
    if (localEmail !== email) setEmail(localEmail)
    if (localUsername !== username) setUsername(localUsername)
  }, [localEmail, localUsername, setEmail, setUsername, email, username])

  // Debug current values
  useEffect(() => {
    if (DEBUG_MODE) {
      console.log("Current form state:", {
        step,
        email,
        username,
        localEmail,
        localUsername,
        userId,
        fromProfile,
        user: user ? { id: user.id, email: user.email, username: user.username } : null,
        isUserLoading,
      })
    }
  }, [step, email, username, localEmail, localUsername, userId, fromProfile, user, isUserLoading])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    setDebugInfo(null)
    setDirectCheckResult(null)

    try {
      console.log("Verifying user credentials...")

      // Use local state values
      const normalizedEmail = localEmail.toLowerCase().trim()
      const normalizedUsername = localUsername.toLowerCase().trim()

      console.log("Verification values:", { email: normalizedEmail, username: normalizedUsername })

      const result = await verifyUserCredentials(normalizedEmail, normalizedUsername)

      if (!result.success) {
        console.log("Verification failed:", result.error)

        // Store debug info if available
        if (DEBUG_MODE && result.debug) {
          setDebugInfo(result.debug)
        }

        throw new Error(result.error || "Email and username do not match. Please try again.")
      }

      console.log("User verified successfully, userId:", result.userId)
      // Store the userId for the reset step
      setUserId(result.userId)
      setStep("reset")
      setSuccess("User verified. You can now reset your password.")
    } catch (err) {
      console.error("Error during verification:", err)
      setError(err instanceof Error ? err.message : "Invalid email or username. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setDebugInfo(null)

    // Validate passwords
    if (password !== confirmPassword) {
      setError("Passwords do not match")
      setLoading(false)
      return
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long")
      setLoading(false)
      return
    }

    try {
      // Use local state values
      console.log("Attempting password reset with:", {
        email: localEmail,
        username: localUsername,
        hasPassword: !!password,
        fromProfile,
      })

      // Validate email and username
      if (!localEmail || !localUsername) {
        const missingFields = []
        if (!localEmail) missingFields.push("email")
        if (!localUsername) missingFields.push("username")

        const errorMsg = `Missing required fields: ${missingFields.join(", ")}`
        console.error(errorMsg)

        setDebugInfo({
          message: "Missing required fields",
          email: localEmail,
          username: localUsername,
          user: user ? { email: user.email, username: user.username } : null,
        })

        throw new Error(errorMsg)
      }

      const result = await resetUserPassword(localEmail, localUsername, password)

      if (!result.success) {
        console.log("Password reset failed:", result.error)

        // Store debug info if available
        if (DEBUG_MODE) {
          setDebugInfo({
            message: "Password reset failed",
            details: result.error,
            debug: result.debug,
          })
        }

        throw new Error(result.error || "Failed to reset password")
      }

      console.log("Password reset successful")
      toast({
        title: "Password reset successful",
        description: "Your password has been reset. You can now log in with your new password.",
      })

      // Redirect to login page after successful password reset
      setTimeout(() => {
        if (fromProfile) {
          router.push("/profile")
        } else {
          router.push("/login")
        }
      }, 2000)
    } catch (error) {
      console.error("Error during password reset:", error)
      setError(error instanceof Error ? error.message : "Failed to reset password")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {error && (
        <Alert className="mb-4 bg-red-500/10 border border-red-500/50">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-red-500">{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-4 bg-green-500/10 border border-green-500/50">
          <AlertCircle className="h-4 w-4 text-green-500" />
          <AlertDescription className="text-green-500">{success}</AlertDescription>
        </Alert>
      )}

      {DEBUG_MODE && debugInfo && (
        <Alert className="mb-4 bg-blue-500/10 border border-blue-500/50">
          <Info className="h-4 w-4 text-blue-500" />
          <AlertDescription className="text-blue-500">
            <details>
              <summary>Debug Info</summary>
              <pre className="mt-2 text-xs whitespace-pre-wrap">{JSON.stringify(debugInfo, null, 2)}</pre>
            </details>
          </AlertDescription>
        </Alert>
      )}

      {DEBUG_MODE && directCheckResult && (
        <Alert className="mb-4 bg-purple-500/10 border border-purple-500/50">
          <Bug className="h-4 w-4 text-purple-500" />
          <AlertDescription className="text-purple-500">
            <details>
              <summary>Direct Database Check</summary>
              <pre className="mt-2 text-xs whitespace-pre-wrap">{JSON.stringify(directCheckResult, null, 2)}</pre>
            </details>
          </AlertDescription>
        </Alert>
      )}

      {step === "verify" ? (
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-white">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={localEmail}
              onChange={(e) => setLocalEmail(e.target.value)}
              required
              className="bg-gray-900 border-gray-700"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="username" className="text-white">
              Username
            </Label>
            <Input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={localUsername}
              onChange={(e) => setLocalUsername(e.target.value)}
              required
              className="bg-gray-900 border-gray-700"
            />
          </div>
          <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify Account"
            )}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4">
          {/* Show email and username fields in reset step for clarity */}
          <div className="space-y-2">
            <Label htmlFor="reset-email" className="text-white">
              Email
            </Label>
            <Input
              id="reset-email"
              type="email"
              value={localEmail}
              onChange={(e) => setLocalEmail(e.target.value)}
              required
              className="bg-gray-900 border-gray-700"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reset-username" className="text-white">
              Username
            </Label>
            <Input
              id="reset-username"
              type="text"
              value={localUsername}
              onChange={(e) => setLocalUsername(e.target.value)}
              required
              className="bg-gray-900 border-gray-700"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-white">
              New Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-gray-900 border-gray-700"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-white">
              Confirm Password
            </Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="bg-gray-900 border-gray-700"
              />
            </div>
          </div>
          <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Resetting...
              </>
            ) : (
              "Reset Password"
            )}
          </Button>
        </form>
      )}
    </>
  )
}
