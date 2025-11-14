"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Menu, X, User, Heart, BookmarkCheck, LogOut, Star, LayoutDashboard } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import Image from "next/image"

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const pathname = usePathname()
  const { user, isLoading, logout, isAdmin } = useUser()

  const handleLogout = () => {
    logout()
  }

  // Close menu when route changes
  useEffect(() => {
    setIsMenuOpen(false)
  }, [pathname])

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
            <Link
              href="/"
              className={`text-sm ${pathname === "/" ? "text-white font-medium" : "text-gray-400 hover:text-white"}`}
            >
              Home
            </Link>
            <Link
              href="/discover"
              className={`text-sm ${
                pathname === "/discover" ? "text-white font-medium" : "text-gray-400 hover:text-white"
              }`}
            >
              Discover
            </Link>
            <Link
              href="/mood"
              className={`text-sm ${
                pathname === "/mood" ? "text-white font-medium" : "text-gray-400 hover:text-white"
              }`}
            >
              Mood Match
            </Link>
            <Link
              href="/story"
              className={`text-sm ${
                pathname === "/story" ? "text-white font-medium" : "text-gray-400 hover:text-white"
              }`}
            >
              Story Match
            </Link>
            {user && (
              <Link
                href="/rate-movies"
                className={`text-sm ${
                  pathname === "/rate-movies" ? "text-white font-medium" : "text-gray-400 hover:text-white"
                }`}
              >
                Start Rating
              </Link>
            )}
            {user && (
              <Link href="/recommendations">
                <Button className="bg-yellow-600 hover:bg-yellow-700 text-white">Get Recommendation</Button>
              </Link>
            )}
          </nav>

          {/* User Menu */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="relative group">
                <Button variant="ghost" className="flex items-center space-x-2 text-gray-300 hover:text-white">
                  <User className="h-5 w-5" />
                  <span className="text-sm">{user.name}</span>
                </Button>
                <div className="absolute right-0 mt-2 w-48 bg-gray-900 border border-gray-800 rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                  <div className="py-1">
                    {isAdmin && (
                      <Link
                        href="/admin"
                        className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
                      >
                        <LayoutDashboard className="h-4 w-4 mr-2 text-primary" />
                        Admin Dashboard
                      </Link>
                    )}
                    <Link
                      href="/profile"
                      className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
                    >
                      <User className="h-4 w-4 mr-2" />
                      Profile
                    </Link>
                    <Link
                      href="/favorites"
                      className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
                    >
                      <Heart className="h-4 w-4 mr-2" />
                      Favorites
                    </Link>
                    <Link
                      href="/watchlist"
                      className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
                    >
                      <BookmarkCheck className="h-4 w-4 mr-2" />
                      Watchlist
                    </Link>
                    <Link
                      href="/ratings"
                      className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
                    >
                      <Star className="h-4 w-4 mr-2" />
                      My Ratings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" className="text-gray-300 hover:text-white">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button className="bg-primary hover:bg-primary/90 text-white">Sign Up</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-gray-400 hover:text-white" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-gray-900 border-t border-gray-800">
          <div className="container mx-auto px-4 py-3">
            <nav className="flex flex-col space-y-3">
              <Link href="/" className={`text-sm ${pathname === "/" ? "text-white font-medium" : "text-gray-400"}`}>
                Home
              </Link>
              <Link
                href="/discover"
                className={`text-sm ${pathname === "/discover" ? "text-white font-medium" : "text-gray-400"}`}
              >
                Discover
              </Link>
              <Link
                href="/mood"
                className={`text-sm ${pathname === "/mood" ? "text-white font-medium" : "text-gray-400"}`}
              >
                Mood Match
              </Link>
              <Link
                href="/story"
                className={`text-sm ${pathname === "/story" ? "text-white font-medium" : "text-gray-400"}`}
              >
                Story Match
              </Link>

              {user ? (
                <>
                  <div className="border-t border-gray-800 my-2 pt-2">
                    {isAdmin && (
                      <Link href="/admin" className="flex items-center text-sm text-gray-400 py-1">
                        <LayoutDashboard className="h-4 w-4 mr-2 text-primary" />
                        Admin Dashboard
                      </Link>
                    )}
                    <Link href="/profile" className="flex items-center text-sm text-gray-400 py-1">
                      <User className="h-4 w-4 mr-2" />
                      Profile
                    </Link>
                    <Link href="/favorites" className="flex items-center text-sm text-gray-400 py-1">
                      <Heart className="h-4 w-4 mr-2" />
                      Favorites
                    </Link>
                    <Link href="/watchlist" className="flex items-center text-sm text-gray-400 py-1">
                      <BookmarkCheck className="h-4 w-4 mr-2" />
                      Watchlist
                    </Link>
                    <Link href="/ratings" className="flex items-center text-sm text-gray-400 py-1">
                      <Star className="h-4 w-4 mr-2" />
                      My Ratings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full text-left text-sm text-gray-400 py-1"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </button>
                  </div>
                  <Link
                    href="/rate-movies"
                    className={`text-sm ${pathname === "/rate-movies" ? "text-white font-medium" : "text-gray-400"}`}
                  >
                    Start Rating
                  </Link>
                </>
              ) : (
                <div className="border-t border-gray-800 mt-2 pt-2 flex flex-col space-y-2">
                  <Link href="/login">
                    <Button variant="ghost" className="text-gray-300 hover:text-white w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button className="bg-primary hover:bg-primary/90 text-white w-full">Sign Up</Button>
                  </Link>
                </div>
              )}
              {user && (
                <Link href="/recommendations" className="mt-2">
                  <Button className="w-full bg-yellow-600 hover:bg-yellow-700 text-white">Get Recommendation</Button>
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}
