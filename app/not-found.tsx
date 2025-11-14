import Link from "next/link"
import { Navbar } from "@/components/navbar-static"
import { Button } from "@/components/ui/button"
import { Home, Search } from "lucide-react"

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
        <h1 className="text-9xl font-bold text-primary mb-4">404</h1>
        <h2 className="text-3xl font-bold text-white mb-6">Page Not Found</h2>
        <p className="text-gray-400 max-w-md mb-8">The page you are looking for doesn't exist or has been moved.</p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/">
            <Button className="bg-primary hover:bg-primary/90 text-white">
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
          <Link href="/discover">
            <Button variant="outline" className="border-gray-700 text-gray-300">
              <Search className="mr-2 h-4 w-4" />
              Browse Movies
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
