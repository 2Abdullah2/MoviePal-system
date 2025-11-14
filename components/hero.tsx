"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"

export function Hero() {
  return (
    <div className="relative h-[70vh] min-h-[500px] overflow-hidden">
      {/* Black and Red Gradient Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-black via-black to-[#9D1217] z-10" />
      </div>

      {/* Hero Content */}
      <div className="container relative mx-auto px-4 h-full flex flex-col justify-center z-20">
        <div className="max-w-2xl">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4">
            Not sure what to watch? Let MoviePal decide! 🍿🎬
          </h1>
          <p className="text-lg md:text-xl text-gray-300 mb-8">
            Get personalized movie recommendations that match your taste. Start exploring now!
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/discover">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-white">
                <Search className="mr-2 h-5 w-5" />
                Browse Movies
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
