"use server"

import { createClient } from "@supabase/supabase-js"

export async function getUserRatings(userId: string) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    const { data, error } = await supabase
      .from("ratings")
      .select(
        `
        rating_id,
        rating,
        date_rated,
        movies (
          movie_id,
          movie_title,
          poster_path
        )
      `,
      )
      .eq("user_id", userId)
      .order("date_rated", { ascending: false })

    if (error) {
      console.error("Error fetching user ratings:", error)
      throw new Error("Failed to fetch user ratings")
    }

    return data.map((item) => ({
      rating_id: item.rating_id,
      movie_id: item.movies.movie_id,
      movie_title: item.movies.movie_title,
      poster_path: item.movies.poster_path,
      rating: item.rating,
      date_rated: item.date_rated,
    }))
  } catch (error) {
    console.error("Error in getUserRatings:", error)
    return []
  }
}

export async function getUserFavorites(userId: string) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    const { data, error } = await supabase
      .from("favorites")
      .select(
        `
        favorite_id,
        date_added,
        movies (
          movie_id,
          movie_title,
          poster_path,
          release_date,
          vote_average
        )
      `,
      )
      .eq("user_id", userId)
      .order("date_added", { ascending: false })

    if (error) {
      console.error("Error fetching user favorites:", error)
      throw new Error("Failed to fetch user favorites")
    }

    return data.map((item) => ({
      id: item.movies.movie_id,
      title: item.movies.movie_title,
      posterPath: item.movies.poster_path,
      releaseDate: item.release_date,
      voteAverage: item.vote_average,
      dateAdded: item.date_added,
    }))
  } catch (error) {
    console.error("Error in getUserFavorites:", error)
    return []
  }
}

export async function getUserWatchlist(userId: string) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    const { data, error } = await supabase
      .from("watchlist")
      .select(
        `
        watchlist_id,
        date_added,
        movies (
          movie_id,
          movie_title,
          poster_path,
          release_date,
          vote_average
        )
      `,
      )
      .eq("user_id", userId)
      .order("date_added", { ascending: false })

    if (error) {
      console.error("Error fetching user watchlist:", error)
      throw new Error("Failed to fetch user watchlist")
    }

    return data.map((item) => ({
      id: item.movies.movie_id,
      title: item.movies.movie_title,
      posterPath: item.movies.poster_path,
      releaseDate: item.release_date,
      voteAverage: item.vote_average,
      dateAdded: item.date_added,
    }))
  } catch (error) {
    console.error("Error in getUserWatchlist:", error)
    return []
  }
}

export async function addRating(userId: string, movieId: number, rating: number) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Check if rating already exists
    const { data: existingRating } = await supabase
      .from("ratings")
      .select("rating_id")
      .eq("user_id", userId)
      .eq("movie_id", movieId)
      .single()

    if (existingRating) {
      // Update existing rating
      const { error } = await supabase
        .from("ratings")
        .update({ rating, date_rated: new Date().toISOString() })
        .eq("rating_id", existingRating.rating_id)

      if (error) {
        console.error("Error updating rating:", error)
        throw new Error("Failed to update rating")
      }
    } else {
      // Add new rating
      const { error } = await supabase.from("ratings").insert({
        user_id: userId,
        movie_id: movieId,
        rating,
      })

      if (error) {
        console.error("Error adding rating:", error)
        throw new Error("Failed to add rating")
      }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in addRating:", error)
    return { success: false, error: String(error) }
  }
}

export async function toggleFavorite(userId: string, movieId: number) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Check if movie is already in favorites
    const { data: existingFavorite } = await supabase
      .from("favorites")
      .select("favorite_id")
      .eq("user_id", userId)
      .eq("movie_id", movieId)
      .single()

    if (existingFavorite) {
      // Remove from favorites
      const { error } = await supabase.from("favorites").delete().eq("favorite_id", existingFavorite.favorite_id)

      if (error) {
        console.error("Error removing from favorites:", error)
        throw new Error("Failed to remove from favorites")
      }

      return { isFavorite: false }
    } else {
      // Add to favorites
      const { error } = await supabase.from("favorites").insert({
        user_id: userId,
        movie_id: movieId,
      })

      if (error) {
        console.error("Error adding to favorites:", error)
        throw new Error("Failed to add to favorites")
      }

      return { isFavorite: true }
    }
  } catch (error) {
    console.error("Error in toggleFavorite:", error)
    return { isFavorite: false, error: String(error) }
  }
}

export async function toggleWatchlist(userId: string, movieId: number) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Check if movie is already in watchlist
    const { data: existingWatchlist } = await supabase
      .from("watchlist")
      .select("watchlist_id")
      .eq("user_id", userId)
      .eq("movie_id", movieId)
      .single()

    if (existingWatchlist) {
      // Remove from watchlist
      const { error } = await supabase.from("watchlist").delete().eq("watchlist_id", existingWatchlist.watchlist_id)

      if (error) {
        console.error("Error removing from watchlist:", error)
        throw new Error("Failed to remove from watchlist")
      }

      return { isInWatchlist: false }
    } else {
      // Add to watchlist
      const { error } = await supabase.from("watchlist").insert({
        user_id: userId,
        movie_id: movieId,
      })

      if (error) {
        console.error("Error adding to watchlist:", error)
        throw new Error("Failed to add to watchlist")
      }

      return { isInWatchlist: true }
    }
  } catch (error) {
    console.error("Error in toggleWatchlist:", error)
    return { isInWatchlist: false, error: String(error) }
  }
}

export async function submitMovieRequest(
  userId: string,
  requestData: {
    movieTitle: string
    director?: string
    releaseYear?: string
    actors?: string
    description?: string
    additionalInfo?: string
  },
) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    const { error } = await supabase.from("movie_requests").insert({
      user_id: userId,
      movie_title: requestData.movieTitle,
      director: requestData.director || null,
      release_year: requestData.releaseYear || null,
      actors: requestData.actors || null,
      description: requestData.description || null,
      additional_info: requestData.additionalInfo || null,
      status: "pending",
    })

    if (error) {
      console.error("Error submitting movie request:", error)
      throw new Error("Failed to submit movie request")
    }

    return { success: true }
  } catch (error) {
    console.error("Error in submitMovieRequest:", error)
    return { success: false, error: String(error) }
  }
}

// Create a direct Supabase client for getUserStats
export async function getUserStats(userId: string) {
  try {
    // Create a direct Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      return getDefaultStats()
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Get ratings count
    const { count: ratingsCount, error: ratingsError } = await supabase
      .from("ratings")
      .select("rating_id", { count: "exact", head: true })
      .eq("user_id", userId)

    if (ratingsError) {
      console.error("Error fetching ratings count:", ratingsError)
    }

    // Get favorites count
    const { count: favoritesCount, error: favoritesError } = await supabase
      .from("favorites")
      .select("favorite_id", { count: "exact", head: true })
      .eq("user_id", userId)

    if (favoritesError) {
      console.error("Error fetching favorites count:", favoritesError)
    }

    // Get watchlist count
    const { count: watchlistCount, error: watchlistError } = await supabase
      .from("watchlist")
      .select("watchlist_id", { count: "exact", head: true })
      .eq("user_id", userId)

    if (watchlistError) {
      console.error("Error fetching watchlist count:", watchlistError)
    }

    return {
      moviesWatched: ratingsCount || 0,
      moviesInFavorites: favoritesCount || 0,
      moviesInWatchlist: watchlistCount || 0,
      // Return empty arrays for these properties to maintain compatibility
      topGenres: [],
      topDirectors: [],
      topActors: [],
    }
  } catch (error) {
    console.error("Error in getUserStats:", error)
    return getDefaultStats()
  }
}

// Helper function to return default stats
function getDefaultStats() {
  return {
    moviesWatched: 0,
    moviesInFavorites: 0,
    moviesInWatchlist: 0,
    topGenres: [],
    topDirectors: [],
    topActors: [],
  }
}

export async function deleteUserAccount(userId: string) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing")
      throw new Error("Failed to initialize Supabase client")
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Log the userId before attempting deletion
    console.log(`Attempting to delete user with ID: ${userId}`)

    // Delete the user account
    const { error } = await supabase.from("users").delete().eq("user_id", userId)

    if (error) {
      console.error("Error deleting account:", error)
      return { success: false, error: `Failed to delete account: ${error.message}` }
    }

    return { success: true }
  } catch (error) {
    console.error("Error deleting account:", error)
    return {
      success: false,
      error: `Failed to delete account: ${error instanceof Error ? error.message : String(error)}`,
    }
  }
}
