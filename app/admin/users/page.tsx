"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import AdminNav from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { Trash2, RefreshCw, AlertCircle, Users } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getSupabaseBrowserClient } from "@/lib/supabase-browser"
import { Card, CardContent } from "@/components/ui/card"

interface UserData {
  user_id: string
  username: string
  email: string
  full_name: string | null
  join_date: string
  last_login: string | null
  is_admin: boolean
}

export default function AdminUsersPage() {
  const { toast } = useToast()
  const [users, setUsers] = useState<UserData[]>([])
  const [filteredUsers, setFilteredUsers] = useState<UserData[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [processingUser, setProcessingUser] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState({
    totalUsers: 0,
    newUsersThisMonth: 0,
  })

  const fetchUsers = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Create Supabase client
      const supabase = getSupabaseBrowserClient()

      // Fetch user data from the API
      const { data, error } = await supabase.from("users").select("*").order("join_date", { ascending: false })

      if (error) {
        console.error("Error fetching users:", error)
        throw new Error(`Failed to fetch users: ${error.message}`)
      }

      setUsers(data || [])
      setFilteredUsers(data || [])

      // Calculate stats
      const now = new Date()
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      const newUsersThisMonth = data ? data.filter((user) => new Date(user.join_date) >= firstDayOfMonth).length : 0

      setStats({
        totalUsers: data ? data.length : 0,
        newUsersThisMonth,
      })
    } catch (error) {
      console.error("Error fetching users:", error)
      setError(`${error instanceof Error ? error.message : String(error)}`)
      setUsers([])
      setFilteredUsers([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredUsers(users)
    } else {
      const filtered = users.filter(
        (user) =>
          user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (user.full_name && user.full_name.toLowerCase().includes(searchTerm.toLowerCase())),
      )
      setFilteredUsers(filtered)
    }
  }, [searchTerm, users])

  const handleToggleAdmin = async (userId: string, isCurrentlyAdmin: boolean) => {
    setProcessingUser(userId)
    try {
      // Make API call to toggle admin status
      const response = await fetch(`/api/admin/users/${userId}/toggle-admin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isAdmin: isCurrentlyAdmin }),
      })

      if (!response.ok) {
        throw new Error("Failed to update user")
      }

      const data = await response.json()

      // Update local state
      setUsers((prevUsers) =>
        prevUsers.map((user) => (user.user_id === userId ? { ...user, is_admin: !isCurrentlyAdmin } : user)),
      )

      toast({
        title: "User updated",
        description: `Admin privileges ${!isCurrentlyAdmin ? "granted" : "revoked"}`,
      })
    } catch (error) {
      console.error("Error updating user:", error)
      toast({
        title: "Error",
        description: "An error occurred while updating user",
        variant: "destructive",
      })
    } finally {
      setProcessingUser(null)
    }
  }

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!confirm(`Are you sure you want to delete user "${username}"? This action cannot be undone.`)) {
      return
    }

    setProcessingUser(userId)
    try {
      // Make API call to delete user
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to delete user")
      }

      // Update local state
      setUsers((prevUsers) => prevUsers.filter((user) => user.user_id !== userId))
      setFilteredUsers((prevUsers) => prevUsers.filter((user) => user.user_id !== userId))

      toast({
        title: "User deleted",
        description: `User "${username}" has been deleted`,
      })
    } catch (error) {
      console.error("Error deleting user:", error)
      toast({
        title: "Error",
        description: "An error occurred while deleting user",
        variant: "destructive",
      })
    } finally {
      setProcessingUser(null)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-64 flex-shrink-0">
            <AdminNav />
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-2xl font-bold text-white">User Management</h1>
              <Button variant="outline" size="sm" onClick={fetchUsers} disabled={isLoading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>

            {error && (
              <Alert className="mb-6 bg-red-900/20 border-red-900 text-red-300">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Database Connection Error</AlertTitle>
                <AlertDescription>
                  {error}
                  <div className="mt-2">
                    <Button variant="outline" size="sm" className="border-red-900 text-red-300" onClick={fetchUsers}>
                      <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                      Retry Connection
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Stats Card */}
            <div className="mb-6">
              <Card className="bg-black/60 border-gray-800">
                <CardContent className="pt-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-blue-900/20 rounded-full flex items-center justify-center mr-4">
                      <Users className="h-6 w-6 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Total Users</p>
                      <h3 className="text-2xl font-bold text-white">{stats.totalUsers}</h3>
                      <p className="text-xs text-green-500">+{stats.newUsersThisMonth} this month</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="bg-black/60 border border-gray-800 rounded-lg p-6">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Username</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Role</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => (
                        <tr key={user.user_id} className="border-b border-gray-800 hover:bg-gray-900/50">
                          <td className="px-4 py-3">
                            <div className="text-white font-medium">{user.username}</div>
                          </td>
                          <td className="px-4 py-3 text-gray-400">{user.is_admin ? "Admin" : "User"}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center space-x-2">
                              <Switch
                                checked={user.is_admin}
                                onCheckedChange={() => handleToggleAdmin(user.user_id, user.is_admin)}
                                disabled={processingUser === user.user_id}
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-red-900 text-red-500 hover:bg-red-900/20"
                                onClick={() => handleDeleteUser(user.user_id, user.username)}
                                disabled={processingUser === user.user_id}
                              >
                                {processingUser === user.user_id ? (
                                  <div className="h-4 w-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                          No users found matching your search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
