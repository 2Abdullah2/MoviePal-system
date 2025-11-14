"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"

// Define user type
interface User {
  id: string
  email: string
  name?: string
  isAdmin?: boolean
}

// Define context type
interface UserContextType {
  user: User | null
  isLoading: boolean
  isAdmin: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
}

// Create context with default values
export const UserContext = createContext<UserContextType>({
  user: null,
  isLoading: true,
  isAdmin: false,
  login: async () => ({ success: false, error: "Not implemented" }),
  logout: async () => {},
})

// Provider component
export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkUserSession = async () => {
      setIsLoading(true)
      try {
        // First try to get user from API
        const response = await fetch("/api/auth/check-session")
        const data = await response.json()

        if (data.user) {
          setUser(data.user)
          setIsAdmin(data.user.isAdmin === true)
          localStorage.setItem("user", JSON.stringify(data.user))
        } else {
          // Fallback to localStorage
          const storedUser = localStorage.getItem("user")
          if (storedUser) {
            const parsedUser = JSON.parse(storedUser)
            setUser(parsedUser)
            setIsAdmin(parsedUser.isAdmin === true)
          } else {
            setUser(null)
            setIsAdmin(false)
          }
        }
      } catch (error) {
        console.error("Error checking session:", error)
        // Fallback to localStorage
        const storedUser = localStorage.getItem("user")
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser)
          setUser(parsedUser)
          setIsAdmin(parsedUser.isAdmin === true)
        } else {
          setUser(null)
          setIsAdmin(false)
        }
      } finally {
        setIsLoading(false)
      }
    }

    checkUserSession()
  }, [])

  // Login function
  const login = async (email: string, password: string) => {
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

      if (data.success && data.user) {
        setUser(data.user)
        setIsAdmin(data.user.isAdmin === true)
        localStorage.setItem("user", JSON.stringify(data.user))
        return { success: true }
      }

      return { success: false, error: "Login failed" }
    } catch (error) {
      console.error("Login error:", error)
      return { success: false, error: "An unexpected error occurred" }
    }
  }

  // Logout function
  const logout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      })
    } catch (error) {
      console.error("Error during logout:", error)
    }

    setUser(null)
    setIsAdmin(false)
    localStorage.removeItem("user")
    router.push("/login")
  }

  return <UserContext.Provider value={{ user, isLoading, isAdmin, login, logout }}>{children}</UserContext.Provider>
}

// Custom hook to use the context
export function useUser() {
  return useContext(UserContext)
}
