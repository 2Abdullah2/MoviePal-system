"use client"

import { useContext } from "react"
import { UserContext } from "@/contexts/user-context"

// Safe version of useUser that doesn't throw errors
export function useSafeUser() {
  const context = useContext(UserContext)
  return context
}
