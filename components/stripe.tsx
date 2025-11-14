"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements } from "@stripe/react-stripe-js"

interface StripeProps {
  children: React.ReactNode
  options: {
    mode: "payment" | "subscription"
    amount: number
    currency: string
  }
  className?: string
}

// Mock Stripe public key for demo purposes
const stripePromise = loadStripe("pk_test_mock_key_for_demo_purposes")

export function Stripe({ children, options, className }: StripeProps) {
  const [clientSecret, setClientSecret] = useState("")

  useEffect(() => {
    // In a real implementation, this would fetch from your API
    // to create a payment intent or subscription
    const mockClientSecret = "pi_mock_secret_" + Math.random().toString(36).substring(2, 15)
    setClientSecret(mockClientSecret)
  }, [options])

  return (
    <div className={className}>
      {clientSecret && (
        <Elements
          stripe={stripePromise}
          options={{
            clientSecret,
            appearance: {
              theme: "night",
              variables: {
                colorPrimary: "#9D1217",
              },
            },
          }}
        >
          {children}
        </Elements>
      )}
    </div>
  )
}
