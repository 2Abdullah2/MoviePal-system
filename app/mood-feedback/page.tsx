"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { useUser } from "@/contexts/user-context"
import { RefreshCw, BarChart, Check, X } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { formatPosterUrl } from "@/lib/image-utils"

interface MovieDetails {
  movie_id: number
  title: string
  poster_path: string
  positive_affect: number
  negative_affect: number
}

interface FeedbackItem {
  feedback_id: number
  movie_id: number
  positive_affect: number
  negative_affect: number
  feedback_date: string
  status: "pending" | "approved" | "rejected"
  admin_notes: string | null
  movies: MovieDetails
}

export default function MoodFeedbackPage() {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState("all")
  const [sorting, setSorting] = useState("newest")
  const { user } = useUser()
  const { toast } = useToast()
  const [stats, setStats] = useState({
    totalFeedback: 0,
    approvedFeedback: 0,
    pendingFeedback: 0,
    rejectedFeedback: 0,
    contributionScore: 0,
  })

  useEffect(() => {
    if (user) {
      fetchUserFeedback()
    }
  }, [user, sorting, filter])

  const fetchUserFeedback = async () => {
    if (!user) return

    setLoading(true)
    try {
      const response = await fetch(`/api/user/mood-feedback`)

      if (!response.ok) {
        throw new Error("Failed to fetch mood feedback")
      }

      const data = await response.json()
      let feedbackData = data.feedback || []

      // Filter based on status
      if (filter !== "all") {
        feedbackData = feedbackData.filter((item: FeedbackItem) => item.status === filter)
      }

      // Sort the data
      feedbackData.sort((a: FeedbackItem, b: FeedbackItem) => {
        const dateA = new Date(a.feedback_date).getTime()
        const dateB = new Date(b.feedback_date).getTime()

        if (sorting === "newest") {
          return dateB - dateA
        } else if (sorting === "oldest") {
          return dateA - dateB
        } else if (sorting === "positive") {
          return b.positive_affect - a.positive_affect
        } else if (sorting === "negative") {
          return b.negative_affect - a.negative_affect
        }
        return 0
      })

      setFeedback(feedbackData)

      // Calculate stats
      const total = feedbackData.length
      const approved = feedbackData.filter((item: FeedbackItem) => item.status === "approved").length
      const pending = feedbackData.filter((item: FeedbackItem) => item.status === "pending").length
      const rejected = feedbackData.filter((item: FeedbackItem) => item.status === "rejected").length

      setStats({
        totalFeedback: total,
        approvedFeedback: approved,
        pendingFeedback: pending,
        rejectedFeedback: rejected,
        contributionScore: approved * 5, // Simple score calculation
      })
    } catch (err) {
      console.error("Error fetching mood feedback:", err)
      setError(err instanceof Error ? err.message : "Failed to load feedback")
      toast({
        title: "Error",
        description: "Failed to load your mood feedback. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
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
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-black">
        <Navbar />
        <div className="container mx-auto px-4 py-16">
          <Card className="border-gray-800 bg-gray-900">
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <h2 className="text-xl font-medium text-white mb-4">Please Log In</h2>
                <p className="text-gray-400 mb-6">You need to be logged in to view your mood feedback</p>
                <Button asChild>
                  <Link href="/login">Log In</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <Navbar />
      <div className="container mx-auto px-4 py-16">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white">Your Mood Feedback</h1>
          <p className="text-gray-400 mt-2">Track the movie mood feedback you've submitted and their current status</p>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-[#9D1217]/20 flex items-center justify-center">
                  <BarChart className="h-6 w-6 text-[#9D1217]" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Total Submissions</p>
                  <h3 className="text-2xl font-bold text-white">{stats.totalFeedback}</h3>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-green-900/20 flex items-center justify-center">
                  <Check className="h-6 w-6 text-green-500" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Approved</p>
                  <h3 className="text-2xl font-bold text-white">{stats.approvedFeedback}</h3>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-yellow-900/20 flex items-center justify-center">
                  <RefreshCw className="h-6 w-6 text-yellow-500" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Pending</p>
                  <h3 className="text-2xl font-bold text-white">{stats.pendingFeedback}</h3>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-red-900/20 flex items-center justify-center">
                  <X className="h-6 w-6 text-red-500" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-400">Rejected</p>
                  <h3 className="text-2xl font-bold text-white">{stats.rejectedFeedback}</h3>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Contribution Score */}
        {stats.approvedFeedback > 0 && (
          <Card className="bg-gray-900 border-gray-800 mb-8">
            <CardContent className="py-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-gray-400">Your Contribution Score</p>
                  <h3 className="text-2xl font-bold text-[#9D1217]">{stats.contributionScore} points</h3>
                </div>
                <Badge className="bg-[#9D1217] hover:bg-[#9D1217]/90">
                  {stats.approvedFeedback >= 10
                    ? "Expert Contributor"
                    : stats.approvedFeedback >= 5
                      ? "Regular Contributor"
                      : "Contributor"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters and Sorting */}
        <div className="flex flex-col md:flex-row justify-between mb-6 gap-4">
          <Tabs defaultValue="all" className="w-full" value={filter} onValueChange={setFilter}>
            <TabsList className="bg-gray-800">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="rejected">Rejected</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">Sort by:</span>
            <Select defaultValue="newest" value={sorting} onValueChange={setSorting}>
              <SelectTrigger className="w-[180px] bg-gray-800 border-gray-700 text-white">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700 text-white">
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="positive">Highest Positive</SelectItem>
                <SelectItem value="negative">Highest Negative</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="icon"
              onClick={fetchUserFeedback}
              className="border-gray-700 text-gray-300 hover:bg-gray-800"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {/* Feedback List */}
        {loading ? (
          <div className="text-center py-16">
            <div className="animate-spin h-8 w-8 border-4 border-[#9D1217] border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-4 text-gray-400">Loading your feedback...</p>
          </div>
        ) : error ? (
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="py-12 text-center">
              <p className="text-red-500 mb-4">{error}</p>
              <Button onClick={fetchUserFeedback}>Try Again</Button>
            </CardContent>
          </Card>
        ) : feedback.length === 0 ? (
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="py-12 text-center">
              <h3 className="text-xl font-medium text-white mb-4">No Feedback Found</h3>
              <p className="text-gray-400 mb-6">You haven't submitted any mood feedback for movies yet.</p>
              <Button asChild>
                <Link href="/discover">Browse Movies</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {feedback.map((item) => (
              <Card
                key={item.feedback_id}
                className="bg-gray-900 border-gray-800 hover:bg-gray-800/70 transition-colors"
              >
                <Link href={`/movie/${item.movie_id}`}>
                  <div className="aspect-[2/1] relative">
                    <Image
                      src={formatPosterUrl(item.movies.poster_path, item.movies.title) || "/placeholder.svg"}
                      alt={item.movies.title}
                      fill
                      className="object-cover rounded-t-lg"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                    <div className="absolute bottom-2 right-2">{getStatusBadge(item.status)}</div>
                  </div>
                </Link>

                <CardHeader className="pb-2">
                  <CardTitle className="text-lg truncate">
                    <Link href={`/movie/${item.movie_id}`}>{item.movies.title}</Link>
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <div className="text-xs text-gray-400 mb-4">Submitted on {formatDate(item.feedback_date)}</div>

                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-green-400">Positive Affect</span>
                        <span>{item.positive_affect.toFixed(1)}</span>
                      </div>
                      <div className="w-full h-2 bg-gray-800 rounded-full">
                        <div
                          className="h-full bg-green-500 rounded-full"
                          style={{ width: `${Math.min(100, item.positive_affect * 10)}%` }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-red-400">Negative Affect</span>
                        <span>{item.negative_affect.toFixed(1)}</span>
                      </div>
                      <div className="w-full h-2 bg-gray-800 rounded-full">
                        <div
                          className="h-full bg-red-500 rounded-full"
                          style={{ width: `${Math.min(100, item.negative_affect * 10)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Comparison with system values */}
                  <div className="mt-4 pt-4 border-t border-gray-800">
                    <div className="flex justify-between items-center text-xs text-gray-400">
                      <span>System Values:</span>
                      <div>
                        <span className="text-green-400 mr-2">+{item.movies.positive_affect?.toFixed(1) || "N/A"}</span>
                        <span className="text-red-400">-{item.movies.negative_affect?.toFixed(1) || "N/A"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Admin notes for rejected feedback */}
                  {item.status === "rejected" && item.admin_notes && (
                    <div className="mt-4 p-3 bg-red-900/20 rounded-md text-xs text-gray-300">
                      <strong className="text-red-400">Admin Note:</strong> {item.admin_notes}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
