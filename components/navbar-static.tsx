import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Menu } from "lucide-react"
import Image from "next/image"

export function Navbar() {
  return (
    <header className="bg-black/80 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="relative h-10 w-10 flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="MoviePal Logo"
                width={40}
                height={40}
                className="object-contain"
                priority
                unoptimized
              />
            </div>
            <span className="text-xl font-bold text-white">MoviePal</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="/" className="text-sm text-gray-400 hover:text-white">
              Home
            </Link>
            <Link href="/discover" className="text-sm text-gray-400 hover:text-white">
              Discover
            </Link>
            <Link href="/mood" className="text-sm text-gray-400 hover:text-white">
              Mood Match
            </Link>
            <Link href="/story" className="text-sm text-gray-400 hover:text-white">
              Story Match
            </Link>
          </nav>

          {/* User Menu */}
          <div className="hidden md:flex items-center space-x-4">
            <Link href="/login">
              <Button variant="ghost" className="text-gray-300 hover:text-white">
                Sign In
              </Button>
            </Link>
            <Link href="/signup">
              <Button className="bg-primary hover:bg-primary/90 text-white">Sign Up</Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-gray-400 hover:text-white">
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>
    </header>
  )
}
