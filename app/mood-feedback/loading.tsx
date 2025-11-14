import { Navbar } from "@/components/navbar"
import { Card, CardContent } from "@/components/ui/card"

export default function Loading() {
  return (
    <div className="min-h-screen bg-black">
      <Navbar />
      <div className="container mx-auto px-4 py-16">
        <div className="mb-6">
          <div className="h-8 w-64 bg-gray-800 rounded animate-pulse mb-2"></div>
          <div className="h-4 w-96 bg-gray-800 rounded animate-pulse"></div>
        </div>

        {/* Stats placeholder */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array(4)
            .fill(null)
            .map((_, i) => (
              <Card key={i} className="bg-gray-900 border-gray-800">
                <CardContent className="pt-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 rounded-full bg-gray-800 animate-pulse"></div>
                    <div className="ml-4 flex-1">
                      <div className="h-4 w-24 bg-gray-800 rounded animate-pulse mb-2"></div>
                      <div className="h-6 w-12 bg-gray-800 rounded animate-pulse"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>

        {/* Filters placeholder */}
        <div className="flex flex-col md:flex-row justify-between mb-6 gap-4">
          <div className="h-10 w-full md:w-80 bg-gray-800 rounded animate-pulse"></div>
          <div className="h-10 w-48 bg-gray-800 rounded animate-pulse"></div>
        </div>

        {/* Feedback cards placeholder */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(6)
            .fill(null)
            .map((_, i) => (
              <Card key={i} className="bg-gray-900 border-gray-800">
                <div className="aspect-[2/1] bg-gray-800 rounded-t-lg animate-pulse"></div>
                <CardContent>
                  <div className="h-6 w-36 bg-gray-800 rounded animate-pulse mb-4 mt-2"></div>
                  <div className="h-4 w-24 bg-gray-800 rounded animate-pulse mb-4"></div>
                  <div className="space-y-4">
                    <div className="h-4 w-full bg-gray-800 rounded animate-pulse"></div>
                    <div className="h-4 w-full bg-gray-800 rounded animate-pulse"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      </div>
    </div>
  )
}
