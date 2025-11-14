export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black to-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="relative w-20 h-20 mx-auto">
          <div className="absolute inset-0 border-4 border-gray-700 border-t-white rounded-full animate-spin"></div>
        </div>
        <p className="mt-6 text-gray-400 text-lg">Loading story match...</p>
      </div>
    </div>
  )
}
