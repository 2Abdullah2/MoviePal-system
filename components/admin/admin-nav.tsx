"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Film, Users, MessageSquare } from "lucide-react"

export default function AdminNav() {
  const pathname = usePathname()

  const isActive = (path: string) => {
    return pathname === path
  }

  return (
    <nav className="space-y-2">
      <Link
        href="/admin"
        className={`flex items-center space-x-2 px-4 py-2 rounded-md hover:bg-gray-800 ${
          isActive("/admin") ? "bg-primary text-white" : "text-gray-400"
        }`}
      >
        <Film className="h-4 w-4" />
        <span>Movies</span>
      </Link>
      <Link
        href="/admin/users"
        className={`flex items-center space-x-2 px-4 py-2 rounded-md hover:bg-gray-800 ${
          isActive("/admin/users") ? "bg-primary text-white" : "text-gray-400"
        }`}
      >
        <Users className="h-4 w-4" />
        <span>Users</span>
      </Link>
      <Link
        href="/admin/requests"
        className={`flex items-center space-x-2 px-4 py-2 rounded-md hover:bg-gray-800 ${
          isActive("/admin/requests") ? "bg-primary text-white" : "text-gray-400"
        }`}
      >
        <MessageSquare className="h-4 w-4" />
        <span>Requests</span>
      </Link>
      <Link
        href="/admin/mood-feedback"
        className={`flex items-center space-x-2 px-4 py-2 rounded-md hover:bg-gray-800 ${
          isActive("/admin/mood-feedback") ? "bg-primary text-white" : "text-gray-400"
        }`}
      >
        <MessageSquare className="h-4 w-4" />
        <span>Mood Feedback</span>
      </Link>
    </nav>
  )
}
