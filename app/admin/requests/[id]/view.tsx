"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@supabase/supabase-js"

// Simple inline SVG icons to avoid any import issues
const Icons = {
  ArrowLeft: () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 mr-2"
    >
      <path d="m12 19-7-7 7-7"></path>
      <path d="M19 12H5"></path>
    </svg>
  ),
  Film: () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 mr-2"
    >
      <rect width="20" height="20" x="2" y="2" rx="2.18" ry="2.18"></rect>
      <line x1="7" x2="7" y1="2" y2="22"></line>
      <line x1="17" x2="17" y1="2" y2="22"></line>
      <line x1="2" x2="22" y1="12" y2="12"></line>
      <line x1="2" x2="7" y1="7" y2="7"></line>
      <line x1="2" x2="7" y1="17" y2="17"></line>
      <line x1="17" x2="22" y1="17" y2="17"></line>
      <line x1="17" x2="22" y1="7" y2="7"></line>
    </svg>
  ),
  Calendar: () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 mr-1"
    >
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect>
      <line x1="16" x2="16" y1="2" y2="6"></line>
      <line x1="8" x2="8" y1="2" y2="6"></line>
      <line x1="3" x2="21" y1="10" y2="10"></line>
    </svg>
  ),
  User: () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 mr-1"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
      <circle cx="12" cy="7" r="4"></circle>
    </svg>
  ),
  CheckCircle: () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 mr-2"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
  ),
  XCircle: () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 mr-2"
    >
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="15" x2="9" y1="9" y2="15"></line>
      <line x1="9" x2="15" y1="9" y2="15"></line>
    </svg>
  ),
}

// Simple Navbar component to avoid importing
function SimpleNavbar() {
  return (
    <header className="bg-black/80 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <a href="/" className="text-xl font-bold text-white">
            MoviePal
          </a>
        </div>
      </div>
    </header>
  )
}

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

// Create a Supabase client directly
function createSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing Supabase environment variables")
    throw new Error("Missing Supabase environment variables")
  }

  return createClient(supabaseUrl, supabaseAnonKey)
}

export default function RequestDetailsView({ params }: { params: { id: string } }) {
  const { toast } = useToast()
  const router = useRouter()
  const [request, setRequest] = useState<MovieRequest | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    const fetchRequestDetails = async () => {
      try {
        const supabase = createSupabaseClient()

        const { data, error } = await supabase
          .from("movie_requests")
          .select(
            `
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
          `,
          )
          .eq("request_id", params.id)
          .single()

        if (error) {
          console.error("Error fetching request details:", error)
          throw new Error(`Failed to fetch request details: ${error.message}`)
        }

        if (!data) {
          toast({
            title: "Not Found",
            description: "The requested movie request could not be found",
            variant: "destructive",
          })
          router.push("/admin/requests")
          return
        }

        setRequest({
          request_id: data.request_id,
          movie_title: data.movie_title,
          director: data.director,
          release_year: data.release_year,
          actors: data.actors,
          description: data.description,
          additional_info: data.additional_info,
          status: data.status,
          request_date: data.request_date,
          user_id: data.user_id,
          username: data.users?.username || "Unknown User",
        })
      } catch (error) {
        console.error("Error:", error)
        toast({
          title: "Error",
          description: "Failed to load request details",
          variant: "destructive",
        })
      } finally {
        // Add a small delay before removing loading state to prevent flickering
        setTimeout(() => {
          setIsLoading(false)
        }, 100)
      }
    }

    fetchRequestDetails()
  }, [params.id, toast, router])

  const updateRequestStatus = async (status: "approved" | "rejected") => {
    try {
      setIsUpdating(true)
      const supabase = createSupabaseClient()

      const { data, error } = await supabase
        .from("movie_requests")
        .update({ status })
        .eq("request_id", request?.request_id)
        .select()
        .single()

      if (error) {
        throw new Error(error.message || "Failed to update request status")
      }

      // Update local state
      setRequest((prev) => (prev ? { ...prev, status } : null))

      toast({
        title: "Status Updated",
        description: `Request has been ${status}`,
      })
    } catch (error) {
      console.error("Error updating status:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update request status",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <SimpleNavbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col">
          <div className="flex-1">
            <div className="flex items-center mb-6">
              <Button variant="ghost" className="mr-4 text-gray-400 hover:text-white" onClick={() => router.back()}>
                <Icons.ArrowLeft />
                Back
              </Button>
              <h1 className="text-2xl font-bold text-white">Request Details</h1>
            </div>

            {/* Fixed height container to prevent layout shifts */}
            <div className="min-h-[500px]">
              {isLoading ? (
                <div className="flex justify-center items-center h-[500px]">
                  <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full"></div>
                </div>
              ) : request ? (
                <div className="space-y-6 transition-opacity duration-300 ease-in-out">
                  <Card className="bg-black/60 border-gray-800">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="text-xl text-white flex items-center">
                        <Icons.Film />
                        Movie Request
                      </CardTitle>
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
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-4">
                        <div>
                          <h2 className="text-2xl font-bold text-white">{request.movie_title}</h2>
                          {request.director && <p className="text-gray-400">Director: {request.director}</p>}
                          {request.release_year && <p className="text-gray-400">Year: {request.release_year}</p>}
                        </div>

                        <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                          <div className="flex items-center">
                            <Icons.User />
                            Requested by: {request.username}
                          </div>
                          <div className="flex items-center">
                            <Icons.Calendar />
                            {formatDate(request.request_date)}
                          </div>
                        </div>

                        {request.actors && (
                          <div>
                            <h3 className="text-white font-medium mb-1">Actors</h3>
                            <p className="text-gray-400">{request.actors}</p>
                          </div>
                        )}

                        {request.description && (
                          <div>
                            <h3 className="text-white font-medium mb-1">Description</h3>
                            <p className="text-gray-400">{request.description}</p>
                          </div>
                        )}

                        {request.additional_info && (
                          <div>
                            <h3 className="text-white font-medium mb-1">Additional Information</h3>
                            <p className="text-gray-400">{request.additional_info}</p>
                          </div>
                        )}
                      </div>

                      {request.status === "pending" && (
                        <div className="flex gap-4 pt-4">
                          <Button
                            className="bg-green-600 hover:bg-green-700 text-white flex-1"
                            onClick={() => updateRequestStatus("approved")}
                            disabled={isUpdating}
                          >
                            {isUpdating ? (
                              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                            ) : (
                              <Icons.CheckCircle />
                            )}
                            Approve Request
                          </Button>
                          <Button
                            className="bg-red-600 hover:bg-red-700 text-white flex-1"
                            onClick={() => updateRequestStatus("rejected")}
                            disabled={isUpdating}
                          >
                            {isUpdating ? (
                              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                            ) : (
                              <Icons.XCircle />
                            )}
                            Reject Request
                          </Button>
                        </div>
                      )}

                      {request.status === "approved" && (
                        <div className="pt-4">
                          <Button
                            className="bg-primary hover:bg-primary/90 text-white w-full"
                            onClick={() => router.push("/admin/add-movie")}
                          >
                            <Icons.Film />
                            Add Movie to Database
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="mx-auto mb-4 h-16 w-16 text-gray-700">
                    <Icons.Film />
                  </div>
                  <h2 className="text-xl font-medium text-white mb-2">Request Not Found</h2>
                  <p className="text-gray-400">
                    The movie request you're looking for doesn't exist or has been removed.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
