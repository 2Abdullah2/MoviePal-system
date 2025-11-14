"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { useToast } from "@/hooks/use-toast"

interface MovieFeedbackFormProps {
  movieId: number
  movieTitle: string
}

export function MovieFeedbackForm({ movieId, movieTitle }: MovieFeedbackFormProps) {
  const [positiveAffect, setPositiveAffect] = useState(5)
  const [negativeAffect, setNegativeAffect] = useState(5)
  const [loading, setLoading] = useState(false)
  const [existingFeedback, setExistingFeedback] = useState<any>(null)
  const [feedbackLoading, setFeedbackLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    // Check if user has already submitted feedback for this movie
    const checkExistingFeedback = async () => {
      try {
        setFeedbackLoading(true)
        const response = await fetch(`/api/user/mood-feedback?movieId=${movieId}`)

        if (response.ok) {
          const data = await response.json()
          if (data.feedback && data.feedback.length > 0) {
            setExistingFeedback(data.feedback[0])
            setPositiveAffect(data.feedback[0].positive_affect)
            setNegativeAffect(data.feedback[0].negative_affect)
          }
        }
      } catch (error) {
        console.error("Error checking existing feedback:", error)
      } finally {
        setFeedbackLoading(false)
      }
    }

    checkExistingFeedback()
  }, [movieId])

  const handleSubmit = async () => {
    try {
      setLoading(true)

      const response = await fetch("/api/user/mood-feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          movieId,
          positiveAffect,
          negativeAffect,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to submit feedback")
      }

      const data = await response.json()

      toast({
        title: "Feedback Submitted",
        description: "Thank you for your feedback on this movie's mood values!",
      })

      // Update existing feedback state
      setExistingFeedback({
        ...existingFeedback,
        positive_affect: positiveAffect,
        negative_affect: negativeAffect,
        status: "pending",
      })
    } catch (error) {
      console.error("Error submitting feedback:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit feedback",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getFeedbackStatusMessage = () => {
    if (!existingFeedback) return null

    switch (existingFeedback.status) {
      case "pending":
        return "Your feedback is pending review"
      case "approved":
        return "Your feedback has been approved"
      case "rejected":
        return "Your feedback was not approved"
      default:
        return null
    }
  }

  if (feedbackLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading feedback data...</CardTitle>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>How does "{movieTitle}" make you feel?</CardTitle>
      </CardHeader>
      <CardContent>
        {existingFeedback && (
          <div className="mb-4 p-2 rounded bg-gray-100">
            <p className="text-sm">{getFeedbackStatusMessage()}</p>
            {existingFeedback.status === "rejected" && existingFeedback.admin_notes && (
              <p className="text-sm mt-1">Note: {existingFeedback.admin_notes}</p>
            )}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Positive Emotions (happiness, excitement, etc.)</label>
            <div className="flex items-center gap-4">
              <Slider
                value={[positiveAffect]}
                min={0}
                max={10}
                step={0.1}
                onValueChange={(value) => setPositiveAffect(value[0])}
                className="flex-1"
              />
              <span className="w-10 text-center">{positiveAffect.toFixed(1)}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Negative Emotions (sadness, fear, etc.)</label>
            <div className="flex items-center gap-4">
              <Slider
                value={[negativeAffect]}
                min={0}
                max={10}
                step={0.1}
                onValueChange={(value) => setNegativeAffect(value[0])}
                className="flex-1"
              />
              <span className="w-10 text-center">{negativeAffect.toFixed(1)}</span>
            </div>
          </div>

          <Button onClick={handleSubmit} disabled={loading} className="w-full">
            {loading ? "Submitting..." : existingFeedback ? "Update Feedback" : "Submit Feedback"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
