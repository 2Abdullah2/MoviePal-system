import type React from "react"
import { Navbar } from "@/components/navbar-static"

export default function NotFoundLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <Navbar />
      {children}
    </>
  )
}
