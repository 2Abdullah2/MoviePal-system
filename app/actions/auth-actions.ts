"use server"

import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"
import crypto from "crypto"

// Create a Supabase client for server actions
function createServerActionClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
  })
}

export async function verifyUserCredentials(email: string, username: string) {
  try {
    if (!email || !username) {
      return { success: false, error: "Email and username are required", debug: { email, username } }
    }

    const supabase = createServerActionClient()

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()
    const normalizedUsername = username.toLowerCase().trim()

    console.log(`Verifying credentials for email: ${normalizedEmail}, username: ${normalizedUsername}`)

    // Find users with this email
    const { data: users, error: userError } = await supabase
      .from("users")
      .select("user_id, username, email")
      .ilike("email", normalizedEmail)

    if (userError) {
      console.error("Error querying users:", userError)
      return { success: false, error: "Error querying users", debug: userError }
    }

    console.log(`Found ${users?.length || 0} users with email ${normalizedEmail}`)

    // If username is provided, check for matches
    let matchingUser = null
    if (username && users && users.length > 0) {
      matchingUser = users.find((user) => user.username && user.username.toLowerCase().trim() === normalizedUsername)
    }

    if (!matchingUser) {
      console.log("No matching user found")
      return {
        success: false,
        error: "Invalid email or username",
        debug: {
          usersFound: users?.length || 0,
          emailSearched: normalizedEmail,
          usernameSearched: normalizedUsername,
          usernames: users?.map((u) => u.username?.toLowerCase().trim()),
        },
      }
    }

    console.log("User verified successfully:", matchingUser.user_id)
    return { success: true, userId: matchingUser.user_id }
  } catch (error: any) {
    console.error("Error in verifyUserCredentials:", error)
    return { success: false, error: "An unexpected error occurred", debug: error }
  }
}

export async function resetUserPassword(email: string, username: string, newPassword: string) {
  try {
    if (!email || !username || !newPassword) {
      return {
        success: false,
        error: "Email, username, and new password are required",
        debug: {
          emailProvided: !!email,
          usernameProvided: !!username,
          passwordProvided: !!newPassword,
        },
      }
    }

    const supabase = createServerActionClient()

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()
    const normalizedUsername = username.toLowerCase().trim()

    console.log(`Resetting password for email: ${normalizedEmail}, username: ${normalizedUsername}`)

    // First verify the user exists
    const { data: users, error: userError } = await supabase
      .from("users")
      .select("user_id, username, email")
      .ilike("email", normalizedEmail)

    if (userError) {
      console.error("Error querying users:", userError)
      return { success: false, error: "Error querying users", debug: userError }
    }

    if (!users || users.length === 0) {
      console.log("No users found with email:", normalizedEmail)
      return {
        success: false,
        error: "Invalid email or username",
        debug: { emailSearched: normalizedEmail },
      }
    }

    // Find the matching user by username
    const user = users.find((u) => u.username && u.username.toLowerCase().trim() === normalizedUsername)

    if (!user) {
      console.log("No user found with matching username:", normalizedUsername)
      return {
        success: false,
        error: "Invalid email or username",
        debug: {
          usersFound: users.length,
          emailSearched: normalizedEmail,
          usernameSearched: normalizedUsername,
          usernames: users.map((u) => u.username?.toLowerCase().trim()),
        },
      }
    }

    // Create a hash of the new password
    // The password is used as-is (case-sensitive) in the hashing process
    const salt = crypto.randomBytes(16).toString("hex")
    const hash = crypto.pbkdf2Sync(newPassword, salt, 1000, 64, "sha512").toString("hex")
    const hashedPassword = `${salt}:${hash}`

    // Update the password in the users table
    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("user_id", user.user_id)

    if (updateError) {
      console.error("Error updating password:", updateError)
      return { success: false, error: "Failed to update password", debug: updateError }
    }

    console.log("Password reset successful for user:", user.user_id)
    return { success: true }
  } catch (error: any) {
    console.error("Error in resetUserPassword:", error)
    return { success: false, error: "An unexpected error occurred", debug: error }
  }
}
