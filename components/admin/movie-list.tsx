"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Edit, Trash2, ChevronLeft, ChevronRight } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"

interface Movie {
  movie_id: number
  movie_title: string
  director?: string
  release_date: string | null
  vote_average: number | null
  poster_path: string | null
}

interface MovieListProps {
  movies: Movie[]
  onEditMovie?: (movieId: number) => void
  page?: number
  totalPages?: number
  onPageChange?: (page: number) => void
  onMovieDeleted?: () => void
}

export function MovieList({
  movies,
  onEditMovie,
  page = 1,
  totalPages = 1,
  onPageChange,
  onMovieDeleted,
}: MovieListProps) {
  const { toast } = useToast()
  const router = useRouter()
  const [deletingMovieId, setDeletingMovieId] = useState<number | null>(null)

  const handleEditMovie = (movieId: number) => {
    if (onEditMovie) {
      onEditMovie(movieId)
    } else {
      router.push(`/admin/edit-movie/${movieId}`)
    }
  }

  const handleDeleteMovie = async (movieId: number, movieTitle: string) => {
    if (confirm(`Are you sure you want to delete "${movieTitle}"? This action cannot be undone.`)) {
      try {
        setDeletingMovieId(movieId)

        const response = await fetch(`/api/admin/movies/${movieId}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Failed to delete movie")
        }

        toast({
          title: "Success",
          description: `"${movieTitle}" has been deleted.`,
        })

        // Refresh the movie list
        if (onMovieDeleted) {
          onMovieDeleted()
        } else {
          // If no callback provided, refresh the page
          router.refresh()
        }
      } catch (error) {
        console.error("Error deleting movie:", error)
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to delete movie",
          variant: "destructive",
        })
      } finally {
        setDeletingMovieId(null)
      }
    }
  }

  const handlePreviousPage = () => {
    if (page > 1 && onPageChange) {
      onPageChange(page - 1)
    }
  }

  const handleNextPage = () => {
    if (page < totalPages && onPageChange) {
      onPageChange(page + 1)
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    return date.toLocaleDateString()
  }

  if (movies.length === 0) {
    return <div className="text-center py-10 text-gray-500">No movies found</div>
  }

  return (
    <div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-800">
            <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Title</th>
            <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Director</th>
            <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Release Date</th>
            <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Rating</th>
            <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Actions</th>
          </tr>
        </thead>
        <tbody>
          {movies.map((movie) => (
            <tr key={movie.movie_id} className="border-b border-gray-800 hover:bg-gray-800/30">
              <td className="px-6 py-4">
                <span className="font-medium text-white">{movie.movie_title}</span>
              </td>
              <td className="px-6 py-4 text-gray-300">{movie.director || "Unknown"}</td>
              <td className="px-6 py-4 text-gray-300">{formatDate(movie.release_date)}</td>
              <td className="px-6 py-4">
                <div className="flex items-center">
                  <span className="text-yellow-500 mr-1">★</span>
                  <span className="text-white">{movie.vote_average?.toFixed(1) || "N/A"}</span>
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditMovie(movie.movie_id)}
                    className="h-8 w-8 p-0 text-gray-300 hover:bg-gray-800"
                  >
                    <Edit className="h-4 w-4" />
                    <span className="sr-only">Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteMovie(movie.movie_id, movie.movie_title)}
                    disabled={deletingMovieId === movie.movie_id}
                    className="h-8 w-8 p-0 text-red-500 hover:bg-red-900/20"
                  >
                    {deletingMovieId === movie.movie_id ? (
                      <div className="h-4 w-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    <span className="sr-only">Delete</span>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination */}
      {totalPages > 1 && onPageChange && (
        <div className="flex justify-between items-center p-4 border-t border-gray-800">
          <span className="text-sm text-gray-400">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviousPage}
              disabled={page === 1}
              className="border-gray-700 text-gray-300 hover:bg-gray-800"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNextPage}
              disabled={page === totalPages}
              className="border-gray-700 text-gray-300 hover:bg-gray-800"
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default MovieList
