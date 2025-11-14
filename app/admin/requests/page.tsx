"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import AdminNav from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Search, Film, ExternalLink, Plus, MessageSquare } from "lucide-react"
import Link from "next/link"
import { getSupabaseBrowserClient } from "@/lib/supabase-browser"

interface MovieRequest {
  request_id: string
  movie_title: string
  director: string | null
  release_year: string | null
  actors: string | null
  description: string | null
  additional_info: string | null
  status: "pending" | "approved" | "rejected"
  request_date: string
  user_id: string
  username: string
}

export default function AdminRequestsPage() {
  const { toast } = useToast()
  const [requests, setRequests] = useState<MovieRequest[]>([])
  const [filteredRequests, setFilteredRequests] = useState<MovieRequest[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all")

  const fetchRequests = async () => {
    try {
      setIsLoading(true)
      const supabase = getSupabaseBrowserClient()

      const { data, error } = await supabase
        .from("movie_requests")
        .select(`
          request_id,
          movie_title,
          director,
          release_year,
          actors,
          description,
          additional_info,
          status,
          request_date,
          user_id,
          users (
            username
          )
        `)
        .order("request_date", { ascending: false })

      if (error) {
        console.error("Supabase error:", error.message, error.details)
        throw new Error(`Failed to fetch movie requests: ${error.message}`)
      }

      if (!data) {
        console.warn("No data returned from Supabase")
        setRequests([])
        setFilteredRequests([])
        return
      }

      const movieRequests = data.map((request) => ({
        request_id: request.request_id,
        movie_title: request.movie_title,
        director: request.director,
        release_year: request.release_year,
        actors: request.actors,
        description: request.description,
        additional_info: request.additional_info,
        status: request.status,
        request_date: request.request_date,
        user_id: request.user_id,
        username: request.users?.username || "Unknown User",
      }))

      setRequests(movieRequests)
      setFilteredRequests(movieRequests)
    } catch (error) {
      console.error("Error fetching requests:", error)
      toast({
        title: "Error",
        description: "Failed to load movie requests",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  useEffect(() => {
    // Filter requests based on search term and status filter
    let filtered = requests

    if (searchTerm) {
      filtered = filtered.filter(
        (request) =>
          request.movie_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (request.director && request.director.toLowerCase().includes(searchTerm.toLowerCase())) ||
          request.username.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((request) => request.status === statusFilter)
    }

    setFilteredRequests(filtered)
  }, [searchTerm, statusFilter, requests])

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
              <h1 className="text-2xl font-bold text-white">User Movie Requests</h1>
              <Link href="/admin/add-movie">
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Movie
                </Button>
              </Link>
            </div>

            {/* Stats Card */}
            <div className="mb-6">
              <Card className="bg-black/60 border-gray-800">
                <CardContent className="pt-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mr-4">
                      <MessageSquare className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Total Requests</p>
                      <h3 className="text-2xl font-bold text-white">{requests.length}</h3>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="bg-black/60 border border-gray-800 rounded-lg p-6">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                  <Input
                    type="search"
                    placeholder="Search requests..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-gray-900 border-gray-700 pl-10"
                  />
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant={statusFilter === "all" ? "default" : "outline"}
                    size="sm"
                    className={statusFilter === "all" ? "bg-primary text-white" : "border-gray-700 text-gray-300"}
                    onClick={() => setStatusFilter("all")}
                  >
                    All
                  </Button>
                  <Button
                    variant={statusFilter === "pending" ? "default" : "outline"}
                    size="sm"
                    className={
                      statusFilter === "pending" ? "bg-yellow-600 text-white" : "border-gray-700 text-gray-300"
                    }
                    onClick={() => setStatusFilter("pending")}
                  >
                    Pending
                  </Button>
                  <Button
                    variant={statusFilter === "approved" ? "default" : "outline"}
                    size="sm"
                    className={
                      statusFilter === "approved" ? "bg-green-600 text-white" : "border-gray-700 text-gray-300"
                    }
                    onClick={() => setStatusFilter("approved")}
                  >
                    Approved
                  </Button>
                  <Button
                    variant={statusFilter === "rejected" ? "default" : "outline"}
                    size="sm"
                    className={statusFilter === "rejected" ? "bg-red-600 text-white" : "border-gray-700 text-gray-300"}
                    onClick={() => setStatusFilter("rejected")}
                  >
                    Rejected
                  </Button>
                </div>
              </div>

              {isLoading ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
                </div>
              ) : filteredRequests.length > 0 ? (
                <div className="space-y-4">
                  {filteredRequests.map((request) => (
                    <Card key={request.request_id} className="bg-gray-900/50 border-gray-800">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <Film className="h-5 w-5 text-primary" />
                              <h3 className="text-lg font-medium text-white">{request.movie_title}</h3>
                              <Badge
                                className={
                                  request.status === "pending"
                                    ? "bg-yellow-600 text-white"
                                    : request.status === "approved"
                                      ? "bg-green-600 text-white"
                                      : "bg-red-600 text-white"
                                }
                              >
                                {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                              </Badge>
                            </div>
                          </div>
                          <Link href={`/admin/requests/${request.request_id}`}>
                            <Button variant="outline" size="sm">
                              <ExternalLink className="h-4 w-4 mr-2" />
                              View Details
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Film className="h-16 w-16 text-gray-700 mx-auto mb-4" />
                  <h2 className="text-xl font-medium text-white mb-2">No Requests Found</h2>
                  <p className="text-gray-400">There are no movie requests matching your criteria.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
