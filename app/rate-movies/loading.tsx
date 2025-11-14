import { Navbar } from "@/components/navbar"

export default function Loading() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-20 flex flex-col items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-[#9D1217] border-t-transparent rounded-full mb-4"></div>
        <p className="text-gray-400">Loading movies for you to rate...</p>
      </div>
    </div>
  )
}
