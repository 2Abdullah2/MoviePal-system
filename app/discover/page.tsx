"use client"

import { useState, useEffect, useRef } from "react"
import { Navbar } from "@/components/navbar"
import { MovieGrid } from "@/components/movie-grid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Filter, RefreshCw, ChevronLeft, ChevronRight, X, Check, FilmIcon } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useDebounce } from "@/hooks/use-debounce"
import Link from "next/link"

interface Movie {
  id: number | string
  title: string
  posterPath?: string
  releaseDate?: string
  voteAverage?: number
}

interface SearchHistory {
  term: string
  timestamp: number
}

// Define the suggestion interface to match the API response
interface Suggestion {
  id: number | string
  title: string
  exact: boolean
}

// Define the genre interface to match the API response
interface Genre {
  genre_id: number | string
  genre_name: string
}

export default function DiscoverPage() {
  const { toast } = useToast()
  const initialRenderDone = useRef(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // State
  const [query, setQuery] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("moviepal_search_query") || ""
    }
    return ""
  })
  const [genre, setGenre] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("moviepal_search_genre") || ""
    }
    return ""
  })
  const [year, setYear] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("moviepal_search_year") || ""
    }
    return ""
  })
  const [sort, setSort] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("moviepal_search_sort") || "popularity"
    }
    return "popularity"
  })
  const [page, setPage] = useState(() => {
    if (typeof window !== "undefined") {
      const savedPage = sessionStorage.getItem("moviepal_search_page")
      return savedPage ? Number.parseInt(savedPage, 10) : 1
    }
    return 1
  })
  const [totalPages, setTotalPages] = useState(1)
  const [movies, setMovies] = useState<Movie[]>([])
  const [genres, setGenres] = useState<Genre[]>([])
  const [years, setYears] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Autocomplete state
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [didYouMean, setDidYouMean] = useState<string | null>(null)
  const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([])
  const [isTyping, setIsTyping] = useState(false)

  // Debounce search query for API calls
  const debouncedQuery = useDebounce(query, 300)

  // Generate years for filter (1900 to current year) - only run once
  useEffect(() => {
    const currentYear = new Date().getFullYear()
    const yearsList = []
    for (let year = currentYear; year >= 1900; year--) {
      yearsList.push(year.toString())
    }
    setYears(yearsList)
  }, [])

  // Fetch genres - only run once
  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const response = await fetch("/api/genres")
        if (!response.ok) {
          console.error("Failed to fetch genres:", response.status, response.statusText)
          return
        }

        const data = await response.json()
        if (data && Array.isArray(data.genres)) {
          setGenres(data.genres)
        } else {
          console.error("Invalid genres data format:", data)
          setGenres([])
        }
      } catch (error) {
        console.error("Error fetching genres:", error)
        setGenres([])
      }
    }

    fetchGenres()
  }, [])

  // Initial data load - only run once
  useEffect(() => {
    if (!initialRenderDone.current) {
      fetchMovies()
      initialRenderDone.current = true
    }
  }, [])

  // Fetch autocomplete suggestions when query changes
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) {
        setSuggestions([])
        setDidYouMean(null)
        return
      }

      try {
        const response = await fetch(`/api/search/autocomplete?query=${encodeURIComponent(debouncedQuery)}`)
        if (!response.ok) {
          console.error("Failed to fetch suggestions:", response.status, response.statusText)
          return
        }

        const data = await response.json()

        // Make sure suggestions is an array of objects with title property
        if (data.suggestions && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions)
        } else {
          setSuggestions([])
        }

        setDidYouMean(data.didYouMean || null)
      } catch (error) {
        console.error("Error fetching suggestions:", error)
        setSuggestions([])
        setDidYouMean(null)
      }
    }

    fetchSuggestions()
  }, [debouncedQuery])

  // Fetch movies when debounced query changes (real-time search)
  useEffect(() => {
    if (debouncedQuery !== query) {
      setIsTyping(true)
    } else {
      setIsTyping(false)
      if (debouncedQuery.length > 0) {
        fetchMovies()

        // Add to search history
        setSearchHistory((prev) => {
          const newHistory = [
            { term: debouncedQuery, timestamp: Date.now() },
            ...prev.filter((item) => item.term !== debouncedQuery),
          ].slice(0, 5) // Keep only last 5 searches
          return newHistory
        })
      }
    }
  }, [debouncedQuery])

  // Save search state to sessionStorage when it changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("moviepal_search_query", query)
      sessionStorage.setItem("moviepal_search_genre", genre)
      sessionStorage.setItem("moviepal_search_year", year)
      sessionStorage.setItem("moviepal_search_sort", sort)
      sessionStorage.setItem("moviepal_search_page", page.toString())
    }
  }, [query, genre, year, sort, page])

  // Fetch movies from API
  const fetchMovies = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (query) params.set("query", query)
      if (genre && genre !== "all") params.set("genre", genre)
      if (year && year !== "all") params.set("year", year)
      params.set("sort", sort)
      params.set("page", page.toString())

      // Save current search state to sessionStorage
      if (typeof window !== "undefined") {
        sessionStorage.setItem("moviepal_search_query", query)
        sessionStorage.setItem("moviepal_search_genre", genre)
        sessionStorage.setItem("moviepal_search_year", year)
        sessionStorage.setItem("moviepal_search_sort", sort)
        sessionStorage.setItem("moviepal_search_page", page.toString())
      }

      console.log("Fetching movies with params:", Object.fromEntries(params.entries()))

      const response = await fetch(`/api/movies/search?${params.toString()}`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Failed to parse error response" }))
        throw new Error(errorData?.error || `API responded with status ${response.status}`)
      }

      let data
      try {
        const text = await response.text()
        try {
          data = JSON.parse(text)
        } catch (jsonError) {
          console.error("Error parsing JSON response:", jsonError)
          console.error("Raw response:", text)
          throw new Error("Failed to parse API response")
        }
      } catch (error) {
        console.error("Error reading response:", error)
        throw new Error("Failed to read API response")
      }

      console.log("Movies API response:", data)

      // Validate and transform the data
      let validMovies: Movie[] = []

      if (data && Array.isArray(data.movies)) {
        validMovies = data.movies
          .filter((movie: any) => {
            // More thorough validation of movie objects
            if (!movie || typeof movie !== "object") {
              console.warn("Invalid movie object:", movie)
              return false
            }

            // Ensure movie has a valid ID (either as id or movie_id)
            const hasValidId =
              (movie.id !== undefined && movie.id !== null) || (movie.movie_id !== undefined && movie.movie_id !== null)

            if (!hasValidId) {
              console.warn("Movie missing ID:", movie)
              return false
            }

            return true
          })
          .map((movie: any) => {
            // Extract ID, ensuring it's a valid number
            let movieId = movie.id || movie.movie_id

            // Convert string IDs to numbers if needed
            if (typeof movieId === "string") {
              movieId = Number.parseInt(movieId, 10)
              if (isNaN(movieId)) {
                console.warn("Invalid movie ID (not a number):", movie.id || movie.movie_id)
                movieId = 0 // Fallback ID
              }
            }

            // Ensure each movie has the required properties with proper fallbacks
            return {
              id: movieId,
              title: movie.title || movie.movie_title || "Untitled",
              posterPath: movie.posterPath || movie.poster_path || "",
              releaseDate: movie.releaseDate || movie.release_date || "",
              voteAverage: movie.voteAverage || movie.vote_average || 0,
            }
          })
          .filter((movie) => movie.id > 0) // Final filter to ensure only valid IDs pass through

        setMovies(validMovies)
        setTotalPages(data.totalPages || 1)
      } else {
        console.error("Invalid movies data format:", data)
        setMovies([])
        setTotalPages(1)
      }
    } catch (error) {
      console.error("Error fetching movies:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch movies")
      setMovies([])

      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch movies",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Handle suggestion selection
  const handleSelectSuggestion = (suggestion: string) => {
    setQuery(suggestion)
    setShowSuggestions(false)
    setTimeout(() => {
      fetchMovies()
    }, 0)
  }

  // Handle spelling suggestion
  const handleUseSpellingSuggestion = () => {
    if (didYouMean) {
      setQuery(didYouMean)
      setDidYouMean(null)
      setTimeout(() => {
        fetchMovies()
      }, 0)
    }
  }

  // Handle search button click
  const handleSearch = () => {
    setShowSuggestions(false)
    fetchMovies()
  }

  // Handle page change
  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return
    setPage(newPage)
    setTimeout(() => {
      fetchMovies()
      window.scrollTo({ top: 0, behavior: "smooth" })
    }, 0)
  }

  // Reset filters
  const handleResetFilters = () => {
    setQuery("")
    setGenre("")
    setYear("")
    setSort("popularity")
    setPage(1)
    setSuggestions([])
    setDidYouMean(null)
    setTimeout(() => {
      fetchMovies()
    }, 0)
  }

  // Clear search
  const handleClearSearch = () => {
    setQuery("")
    setDidYouMean(null)
    setSuggestions([])
    if (searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }

  return (
    <div className="min-h-screen bg-black">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-8">Discover Movies</h1>

        {/* Search and Filters */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                ref={searchInputRef}
                type="text"
                placeholder="Search movies..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="pl-10 pr-10 bg-gray-900 border-gray-700 text-white"
              />
              {query && (
                <button
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              )}

              {/* Autocomplete suggestions */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-gray-900 border border-gray-700 rounded-md shadow-lg max-h-60 overflow-auto">
                  {suggestions.map((suggestion) => (
                    <div
                      key={typeof suggestion.id === "number" ? suggestion.id : String(suggestion.id)}
                      className="px-4 py-2 text-white hover:bg-gray-800 cursor-pointer"
                      onMouseDown={() => handleSelectSuggestion(suggestion.title)}
                    >
                      {suggestion.title}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Button onClick={handleSearch} className="bg-primary hover:bg-primary/90">
              Search
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="border-gray-700 text-gray-300 hover:text-white"
            >
              <Filter className="mr-2" size={18} />
              Filters
            </Button>
            <Link href="/request-movie">
              <Button
                variant="outline"
                className="border-purple-700 bg-purple-900/20 text-purple-300 hover:bg-purple-800/30 hover:text-purple-200"
              >
                <FilmIcon className="mr-2" size={18} />
                Request Movie
              </Button>
            </Link>
          </div>

          {/* Spelling suggestion */}
          {didYouMean && (
            <div className="mt-2 text-sm">
              <span className="text-gray-400">Did you mean: </span>
              <button
                onClick={handleUseSpellingSuggestion}
                className="text-blue-400 hover:text-blue-300 hover:underline flex items-center"
              >
                {didYouMean} <Check size={14} className="ml-1" />
              </button>
            </div>
          )}

          {/* Search history */}
          {searchHistory.length > 0 && !showSuggestions && !query && (
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="text-xs text-gray-500">Recent searches:</span>
              {searchHistory.map((item) => (
                <button
                  key={item.timestamp}
                  onClick={() => handleSelectSuggestion(item.term)}
                  className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded-full"
                >
                  {item.term}
                </button>
              ))}
            </div>
          )}

          {isFilterOpen && (
            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-4 mb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Genre</label>
                <Select value={genre} onValueChange={setGenre}>
                  <SelectTrigger className="bg-gray-900 border-gray-700 text-white">
                    <SelectValue placeholder="All Genres" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-700 text-white">
                    <SelectItem value="all">All Genres</SelectItem>
                    {genres.map((g) => (
                      <SelectItem
                        key={typeof g.genre_id === "number" ? g.genre_id : String(g.genre_id)}
                        value={g.genre_name}
                      >
                        {g.genre_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Year</label>
                <Select value={year} onValueChange={setYear}>
                  <SelectTrigger className="bg-gray-900 border-gray-700 text-white">
                    <SelectValue placeholder="All Years" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-700 text-white max-h-[300px] overflow-y-auto">
                    <SelectItem value="all">All Years</SelectItem>
                    {years.map((y) => (
                      <SelectItem key={y} value={y}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Sort By</label>
                <Select value={sort} onValueChange={setSort}>
                  <SelectTrigger className="bg-gray-900 border-gray-700 text-white">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-700 text-white">
                    <SelectItem value="popularity">Popularity</SelectItem>
                    <SelectItem value="rating">Rating</SelectItem>
                    <SelectItem value="newest">Release Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-3 flex justify-end">
                <Button variant="ghost" onClick={handleResetFilters} className="text-gray-400 hover:text-white">
                  Reset Filters
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Typing indicator */}
        {isTyping && (
          <div className="mb-4 text-sm text-gray-400 flex items-center">
            <div className="animate-pulse mr-2">Searching</div>
            <div className="flex space-x-1">
              <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
              <div
                className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"
                style={{ animationDelay: "150ms" }}
              ></div>
              <div
                className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"
                style={{ animationDelay: "300ms" }}
              ></div>
            </div>
          </div>
        )}

        {/* Movies Grid with stable loading state */}
        <div className="min-h-[500px]">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="bg-red-900/20 border border-red-900/50 rounded-lg p-6 mb-4">
                <h2 className="text-xl font-semibold text-red-400 mb-2">Error</h2>
                <p className="text-red-300 mb-4">{error}</p>
                <Button
                  onClick={handleSearch}
                  variant="outline"
                  className="border-red-700 text-red-400 hover:bg-red-900/30"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Try Again
                </Button>
              </div>
            </div>
          ) : movies.length === 0 ? (
            <div className="text-center py-12">
              <h2 className="text-xl font-semibold text-white mb-2">No movies found</h2>
              <p className="text-gray-400">Try adjusting your search or filters</p>
            </div>
          ) : (
            <MovieGrid movies={movies} />
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && !isLoading && !error && (
          <div className="flex justify-center items-center mt-8 space-x-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => handlePageChange(page - 1)}
              disabled={page === 1}
              className="border-gray-700 text-gray-300 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex items-center space-x-1">
              {page > 2 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePageChange(1)}
                  className="text-gray-400 hover:text-white"
                >
                  1
                </Button>
              )}

              {page > 3 && <span className="text-gray-500">...</span>}

              {page > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  className="text-gray-400 hover:text-white"
                >
                  {page - 1}
                </Button>
              )}

              <Button variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                {page}
              </Button>

              {page < totalPages && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  className="text-gray-400 hover:text-white"
                >
                  {page + 1}
                </Button>
              )}

              {page < totalPages - 2 && <span className="text-gray-500">...</span>}

              {page < totalPages - 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePageChange(totalPages)}
                  className="text-gray-400 hover:text-white"
                >
                  {totalPages}
                </Button>
              )}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => handlePageChange(page + 1)}
              disabled={page === totalPages}
              className="border-gray-700 text-gray-300 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
