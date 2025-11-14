"use client"

import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import AdminNav from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { RefreshCw, Eye, Check, X } from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase-browser"

interface FeedbackItem {
  feedback_id: number
  user_id: string
  movie_id: number
  positive_affect: number
  negative_affect: number
  feedback_date: string
  status: "pending" | "approved" | "rejected"
  admin_notes: string | null
  movie_title?: string
}

interface PaginationData {
  total: number
  page: number
  limit: number
  pages: number
}

interface StatusCounts {
  total: number
  pending: number
  approved: number
  rejected: number
}

export default function MoodFeedbackPage() {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState("all")
  const [pagination, setPagination] = useState<PaginationData>({
    total: 0,
    page: 1,
    limit: 10,
    pages: 0,
  })
  const [statusCounts, setStatusCounts] = useState<StatusCounts>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  })
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null)
  const [adminNotes, setAdminNotes] = useState<string>("")
  const { toast } = useToast()

  useEffect(() => {
    fetchFeedback()
    fetchStatusCounts()
  }, [status, pagination.page])

  const fetchStatusCounts = async () => {
    try {
      const supabase = getSupabaseBrowserClient()
      if (!supabase) {
        throw new Error("Failed to create Supabase client")
      }

      // Get total count
      const { count: totalCount, error: totalError } = await supabase
        .from("mood_feedback")
        .select("*", { count: "exact", head: true })

      if (totalError) {
        console.error("Error fetching total count:", totalError)
        return
      }

      // Get pending count
      const { count: pendingCount, error: pendingError } = await supabase
        .from("mood_feedback")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending")

      if (pendingError) {
        console.error("Error fetching pending count:", pendingError)
        return
      }

      // Get approved count
      const { count: approvedCount, error: approvedError } = await supabase
        .from("mood_feedback")
        .select("*", { count: "exact", head: true })
        .eq("status", "approved")

      if (approvedError) {
        console.error("Error fetching approved count:", approvedError)
        return
      }

      // Get rejected count
      const { count: rejectedCount, error: rejectedError } = await supabase
        .from("mood_feedback")
        .select("*", { count: "exact", head: true })
        .eq("status", "rejected")

      if (rejectedError) {
        console.error("Error fetching rejected count:", rejectedError)
        return
      }

      setStatusCounts({
        total: totalCount || 0,
        pending: pendingCount || 0,
        approved: approvedCount || 0,
        rejected: rejectedCount || 0,
      })
    } catch (err) {
      console.error("Error fetching status counts:", err)
    }
  }

  const fetchFeedback = async () => {
    try {
      setLoading(true)
      setError(null)

      // Create Supabase client directly in the component
      const supabase = getSupabaseBrowserClient()
      if (!supabase) {
        throw new Error("Failed to create Supabase client")
      }

      console.log("Fetching feedback with status:", status)

      // Build the query
      let query = supabase.from("mood_feedback").select("*", { count: "exact" })

      // Apply status filter if not "all"
      if (status !== "all") {
        query = query.eq("status", status)
      }

      // Apply pagination
      const from = (pagination.page - 1) * pagination.limit
      const to = from + pagination.limit - 1
      query = query.range(from, to).order("feedback_date", { ascending: false })

      // Execute query
      const { data, error: queryError, count } = await query

      if (queryError) {
        console.error("Supabase query error:", queryError)
        throw new Error(`Database error: ${queryError.message}`)
      }

      console.log("Fetched feedback data:", data)

      // Fetch movie titles for all feedback items
      const feedbackWithMovieTitles = await fetchMovieTitles(data || [])

      setFeedback(feedbackWithMovieTitles)
      setPagination((prev) => ({
        ...prev,
        total: count || 0,
        pages: Math.ceil((count || 0) / pagination.limit),
      }))
    } catch (err) {
      console.error("Error fetching mood feedback:", err)
      setError(err instanceof Error ? err.message : "Unknown error occurred while fetching data")
      toast({
        title: "Error",
        description: "Failed to load mood feedback data. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchMovieTitles = async (feedbackItems: FeedbackItem[]): Promise<FeedbackItem[]> => {
    if (!feedbackItems.length) return []

    try {
      const supabase = getSupabaseBrowserClient()
      if (!supabase) {
        throw new Error("Failed to create Supabase client")
      }

      // Get unique movie IDs
      const movieIds = [...new Set(feedbackItems.map((item) => item.movie_id))]

      console.log("Fetching movie titles for IDs:", movieIds)

      // Fetch movie titles
      const { data: movies, error } = await supabase
        .from("movies")
        .select("movie_id, movie_title")
        .in("movie_id", movieIds)

      if (error) {
        console.error("Error fetching movie titles:", error)
        return feedbackItems
      }

      console.log("Fetched movie data:", movies)

      // Create a map of movie_id to movie_title
      const movieTitleMap = new Map(movies?.map((movie) => [movie.movie_id, movie.movie_title]) || [])

      // Add movie titles to feedback items
      return feedbackItems.map((item) => ({
        ...item,
        movie_title: movieTitleMap.get(item.movie_id) || `Unknown Movie (ID: ${item.movie_id})`,
      }))
    } catch (err) {
      console.error("Error in fetchMovieTitles:", err)
      return feedbackItems
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedFeedback) return

    try {
      const supabase = getSupabaseBrowserClient()
      if (!supabase) {
        throw new Error("Failed to create Supabase client")
      }

      const { error } = await supabase
        .from("mood_feedback")
        .update({
          status: newStatus,
          admin_notes: adminNotes.trim() || null,
        })
        .eq("feedback_id", selectedFeedback.feedback_id)

      if (error) {
        throw new Error(`Failed to update feedback: ${error.message}`)
      }

      toast({
        title: "Status updated",
        description: `Feedback has been ${newStatus}`,
      })

      // Refresh the feedback list and close the details view
      setSelectedFeedback(null)
      setAdminNotes("")
      fetchFeedback()
      fetchStatusCounts()
    } catch (err) {
      console.error("Error updating feedback status:", err)
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update status",
        variant: "destructive",
      })
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-600 text-white border-none">Pending</Badge>
      case "approved":
        return <Badge className="bg-green-600 text-white border-none">Approved</Badge>
      case "rejected":
        return <Badge className="bg-red-600 text-white border-none">Rejected</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch (e) {
      return "Invalid date"
    }
  }

  // Add a retry button in the error state
  if (error) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="w-full md:w-64 flex-shrink-0">
              <AdminNav />
            </div>
            <div className="flex-1">
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-8">
                <div className="text-center py-8">
                  <div className="text-red-500 mb-4">Error: {error}</div>
                  <Button onClick={fetchFeedback} variant="default">
                    Retry
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-64 flex-shrink-0">
            <AdminNav />
          </div>

          <div className="flex-1">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-2xl font-bold">Mood Feedback Management</h1>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  fetchFeedback()
                  fetchStatusCounts()
                }}
                className="border-gray-700 text-gray-300 hover:bg-gray-800"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>

            {/* Stats Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card className="bg-gray-900 border-gray-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Total Feedback</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{statusCounts.total}</div>
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Pending</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-yellow-500">{statusCounts.pending}</div>
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Approved</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-500">{statusCounts.approved}</div>
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Rejected</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-red-500">{statusCounts.rejected}</div>
                </CardContent>
              </Card>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col md:flex-row justify-between mb-6 gap-4">
              <Tabs defaultValue="all" className="w-full" value={status} onValueChange={setStatus}>
                <TabsList className="bg-gray-800">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="approved">Approved</TabsTrigger>
                  <TabsTrigger value="pending">Pending</TabsTrigger>
                  <TabsTrigger value="rejected">Rejected</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Content Area */}
            <div className="grid grid-cols-1 gap-6">
              {/* Feedback List */}
              <div>
                {loading ? (
                  <div className="text-center py-16">
                    <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full mx-auto"></div>
                    <p className="mt-4 text-gray-400">Loading feedback data...</p>
                  </div>
                ) : feedback.length === 0 ? (
                  <Card className="bg-gray-900 border-gray-800">
                    <CardContent className="py-12 text-center">
                      <div className="h-16 w-16 text-gray-700 mx-auto mb-4">📋</div>
                      <h2 className="text-xl font-medium text-white mb-2">No Feedback Found</h2>
                      <p className="text-gray-400">There are no mood feedback entries matching your criteria.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-800">
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                              Feedback ID
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                              Movie
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                              Date
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                          {feedback.map((item) => (
                            <tr key={item.feedback_id} className="hover:bg-gray-800/50">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="text-sm font-medium text-white">#{item.feedback_id}</div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-sm font-medium text-white truncate max-w-[200px]">
                                  {item.movie_title || `Movie #${item.movie_id}`}
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="text-sm text-gray-300">{formatDate(item.feedback_date)}</div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">{getStatusBadge(item.status)}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedFeedback(item)
                                    setAdminNotes(item.admin_notes || "")
                                  }}
                                  className="text-gray-300 hover:text-white"
                                >
                                  <Eye className="h-4 w-4" />
                                  <span className="sr-only">View details</span>
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    <div className="px-4 py-3 bg-gray-800 border-t border-gray-700 flex items-center justify-between">
                      <div className="text-sm text-gray-400">
                        Showing {feedback.length} of {pagination.total} results
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                          disabled={pagination.page <= 1}
                          className="border-gray-700 text-gray-300 hover:bg-gray-700"
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setPagination((prev) => ({ ...prev, page: Math.min(prev.pages, prev.page + 1) }))
                          }
                          disabled={pagination.page >= pagination.pages}
                          className="border-gray-700 text-gray-300 hover:bg-gray-700"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Feedback Details Panel */}
            {selectedFeedback && (
              <div className="mt-6">
                <Card className="bg-gray-900 border-gray-800">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg">Feedback Details</CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedFeedback(null)}
                        className="text-gray-400 hover:text-white -mt-1 -mr-2"
                      >
                        ✕
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h3 className="font-medium text-white">
                        {selectedFeedback.movie_title || `Movie #${selectedFeedback.movie_id}`}
                      </h3>
                      <p className="text-xs text-gray-500">{formatDate(selectedFeedback.feedback_date)}</p>
                    </div>

                    <div className="pt-2 border-t border-gray-800">
                      <h4 className="text-sm font-medium text-gray-300 mb-2">User Feedback Values</h4>
                      <div className="space-y-2">
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-green-400">Positive Affect</span>
                            <span>{selectedFeedback.positive_affect.toFixed(1)}</span>
                          </div>
                          <div className="w-full h-2 bg-gray-800 rounded-full">
                            <div
                              className="h-full bg-green-500 rounded-full"
                              style={{ width: `${Math.min(100, selectedFeedback.positive_affect * 10)}%` }}
                            ></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-red-400">Negative Affect</span>
                            <span>{selectedFeedback.negative_affect.toFixed(1)}</span>
                          </div>
                          <div className="w-full h-2 bg-gray-800 rounded-full">
                            <div
                              className="h-full bg-red-500 rounded-full"
                              style={{ width: `${Math.min(100, selectedFeedback.negative_affect * 10)}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {selectedFeedback.status === "pending" && (
                      <div className="pt-2 border-t border-gray-800">
                        <h4 className="text-sm font-medium text-gray-300 mb-2">Admin Notes</h4>
                        <textarea
                          value={adminNotes}
                          onChange={(e) => setAdminNotes(e.target.value)}
                          className="w-full bg-gray-800 border border-gray-700 rounded-md p-2 text-sm text-white"
                          rows={3}
                          placeholder="Add notes about this feedback (optional)"
                        />
                      </div>
                    )}

                    {selectedFeedback.admin_notes && selectedFeedback.status !== "pending" && (
                      <div className="pt-2 border-t border-gray-800">
                        <h4 className="text-sm font-medium text-gray-300 mb-2">Admin Notes</h4>
                        <p className="text-sm text-gray-400">{selectedFeedback.admin_notes}</p>
                      </div>
                    )}

                    {selectedFeedback.status === "pending" ? (
                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-green-900 text-green-500 hover:bg-green-900/20 w-full"
                          onClick={() => handleStatusChange("approved")}
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-red-900 text-red-500 hover:bg-red-900/20 w-full"
                          onClick={() => handleStatusChange("rejected")}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <div className="pt-2 text-center">
                        <Badge className={selectedFeedback.status === "approved" ? "bg-green-600" : "bg-red-600"}>
                          {selectedFeedback.status === "approved" ? "Approved" : "Rejected"}
                        </Badge>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
