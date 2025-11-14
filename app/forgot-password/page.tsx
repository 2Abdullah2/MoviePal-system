"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { AlertCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"

// Update the imports at the top to include createClientComponentClient
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import type { Database } from "@/types/supabase"
import ForgotPasswordForm from "./forgot-password-form"
import { useUser } from "@/contexts/user-context"

// Enable debug mode in development
const DEBUG_MODE = process.env.NODE_ENV === "development" || true // Force debug mode on for troubleshooting

export default function ForgotPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const { user, isLoading: isUserLoading } = useUser()
  const [step, setStep] = useState<"verify" | "reset">("verify")
  const [email, setEmail] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)

  // Add this after the useState declarations
  const [supabaseAvailable, setSupabaseAvailable] = useState<boolean>(true)

  // Check if coming from profile page
  const fromProfile = searchParams.get("from") === "profile"

  // If coming from profile and user is logged in, skip verification
  useEffect(() => {
    if (fromProfile && user && !isUserLoading) {
      console.log("User coming from profile, skipping verification")
      console.log("User data:", { email: user.email, username: user.username, id: user.id })

      setStep("reset")
      setEmail(user.email || "")
      setUsername(user.username || "")
      setUserId(user.id)
      setIsInitialized(true)
    } else if (!fromProfile) {
      // Not from profile, so we're initialized
      setIsInitialized(true)
    }
  }, [fromProfile, user, isUserLoading])

  // Add this useEffect to check if Supabase is available
  useEffect(() => {
    try {
      createClientComponentClient<Database>()
      setSupabaseAvailable(true)
    } catch (error) {
      console.error("Supabase client initialization failed:", error)
      setSupabaseAvailable(false)
    }
  }, [])

  // Add this condition at the beginning of the component's return statement, before the main Card
  if (!supabaseAvailable) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="absolute inset-0 bg-gradient-to-br from-black to-gray-900" />
        <Card className="w-full max-w-md mx-4 bg-black/60 border-gray-800 z-10">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center text-white">Service Unavailable</CardTitle>
            <CardDescription className="text-center">
              We're unable to connect to our authentication service at the moment. Please try again later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert className="mb-4 bg-red-500/10 border border-red-500/50">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-500">
                Authentication service connection error. This might be due to missing environment variables.
              </AlertDescription>
            </Alert>
            <Button onClick={() => router.push("/")} className="w-full bg-primary hover:bg-primary/90 text-white">
              Return to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Show loading state while waiting for user data
  if (fromProfile && isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="absolute inset-0 bg-gradient-to-br from-black to-gray-900" />
        <Card className="w-full max-w-md mx-4 bg-black/60 border-gray-800 z-10">
          <CardHeader className="space-y-1">
            <div className="flex justify-center mb-4">
              <Link href="/" className="flex items-center">
                <Image src="/logo.png" alt="MoviePal Logo" width={50} height={50} className="mr-2" />
                <span className="text-2xl font-bold text-white">MoviePal</span>
              </Link>
            </div>
            <CardTitle className="text-2xl text-center text-white">Reset Password</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-8 w-8 text-primary animate-spin mb-4" />
            <p className="text-white">Loading user data...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Wait until we're initialized
  if (fromProfile && !isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="absolute inset-0 bg-gradient-to-br from-black to-gray-900" />
        <Card className="w-full max-w-md mx-4 bg-black/60 border-gray-800 z-10">
          <CardHeader className="space-y-1">
            <div className="flex justify-center mb-4">
              <Link href="/" className="flex items-center">
                <Image src="/logo.png" alt="MoviePal Logo" width={50} height={50} className="mr-2" />
                <span className="text-2xl font-bold text-white">MoviePal</span>
              </Link>
            </div>
            <CardTitle className="text-2xl text-center text-white">Reset Password</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-8 w-8 text-primary animate-spin mb-4" />
            <p className="text-white">Preparing reset form...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="absolute inset-0 bg-gradient-to-br from-black to-gray-900" />

      <Card className="w-full max-w-md mx-4 bg-black/60 border-gray-800 z-10">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <Link href="/" className="flex items-center">
              <Image src="/logo.png" alt="MoviePal Logo" width={50} height={50} className="mr-2" />
              <span className="text-2xl font-bold text-white">MoviePal</span>
            </Link>
          </div>
          <CardTitle className="text-2xl text-center text-white">Reset Password</CardTitle>
          <CardDescription className="text-center">
            {step === "verify"
              ? "Enter your email and username to verify your account"
              : "Create a new password for your account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ForgotPasswordForm
            step={step}
            setStep={setStep}
            email={email}
            setEmail={setEmail}
            username={username}
            setUsername={setUsername}
            password={password}
            setPassword={setPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            userId={userId}
            setUserId={setUserId}
            toast={toast}
            router={router}
            fromProfile={fromProfile}
          />
        </CardContent>
        <CardFooter className="flex justify-center">
          <Link href="/login" className="text-sm text-primary hover:underline">
            Back to Login
          </Link>
        </CardFooter>
      </Card>
    </div>
  )
}
