"use server"

import { createServerActionClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import type { Database } from "@/types/supabase"

export async function getAdminMovies(page: number, limit: number, searchTerm: string) {
  try {
    const supabase = createServerActionClient<Database>({ cookies })
    const offset = (page - 1) * limit

    const query = supabase
      .from("movies")
      .select(`movie_id, movie_title, poster_path, release_date, vote_average`, {
        count: "exact",
      })
      .ilike("movie_title", `%${searchTerm}%`)
      .order("movie_title", { ascending: true })
      .range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      console.error("Error fetching movies:", error)
      throw new Error("Failed to fetch movies")
    }

    return {
      movies: data || [],
      totalCount: count || 0,
    }
  } catch (error) {
    console.error("Error in getAdminMovies:", error)
    return {
      movies: [],
      totalCount: 0,
    }
  }
}

export async function getAdminUsers(page: number, limit: number, searchTerm: string) {
  try {
    const supabase = createServerActionClient<Database>({ cookies })
    const offset = (page - 1) * limit

    let query = supabase
      .from("users")
      .select(`user_id, username, email, full_name, is_admin, join_date, last_login`, {
        count: "exact",
      })
      .order("username", { ascending: true })
      .range(offset, offset + limit - 1)

    if (searchTerm) {
      query = query.or(`username.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%`)
    }

    const { data, error, count } = await query

    if (error) {
      console.error("Error fetching users:", error)
      throw new Error("Failed to fetch users")
    }

    return {
      users: data || [],
      totalCount: count || 0,
    }
  } catch (error) {
    console.error("Error in getAdminUsers:", error)
    return {
      users: [],
      totalCount: 0,
    }
  }
}

export async function getAdminAnalytics() {
  try {
    const supabase = createServerActionClient<Database>({ cookies })

    // Get total users
    const { count: totalUsers, error: usersError } = await supabase
      .from("users")
      .select("user_id", { count: "exact", head: true })

    if (usersError) {
      console.error("Error fetching total users:", usersError)
    }

    // Get total movies
    const { count: totalMovies, error: moviesError } = await supabase
      .from("movies")
      .select("movie_id", { count: "exact", head: true })

    if (moviesError) {
      console.error("Error fetching total movies:", moviesError)
    }

    // Get total ratings
    const { count: totalRatings, error: ratingsError } = await supabase
      .from("ratings")
      .select("rating_id", { count: "exact", head: true })

    if (ratingsError) {
      console.error("Error fetching total ratings:", ratingsError)
    }

    // Get total favorites
    const { count: totalFavorites, error: favoritesError } = await supabase
      .from("favorites")
      .select("favorite_id", { count: "exact", head: true })

    if (favoritesError) {
      console.error("Error fetching total favorites:", favoritesError)
    }

    // Get total watchlist
    const { count: totalWatchlist, error: watchlistError } = await supabase
      .from("watchlist")
      .select("watchlist_id", { count: "exact", head: true })

    if (watchlistError) {
      console.error("Error fetching total watchlist:", watchlistError)
    }

    // Get new users this month
    const firstDayOfMonth = new Date()
    firstDayOfMonth.setDate(1)
    firstDayOfMonth.setHours(0, 0, 0, 0)

    const { count: newUsersThisMonth, error: newUsersError } = await supabase
      .from("users")
      .select("user_id", { count: "exact", head: true })
      .gte("join_date", firstDayOfMonth.toISOString())

    if (newUsersError) {
      console.error("Error fetching new users this month:", newUsersError)
    }

    // Get top rated movies
    const { data: topRatedMovies, error: topRatedError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, vote_average, vote_count")
      .order("vote_average", { ascending: false })
      .limit(5)

    if (topRatedError) {
      console.error("Error fetching top rated movies:", topRatedError)
    }

    // Get most favorited movies
    const { data: favoriteCounts, error: favoriteCountsError } = await supabase.rpc("get_most_favorited_movies")

    let mostFavoritedMovies = []
    if (!favoriteCountsError && favoriteCounts) {
      mostFavoritedMovies = favoriteCounts
    }

    // Get most watchlisted movies
    const { data: watchlistCounts, error: watchlistCountsError } = await supabase.rpc("get_most_watchlisted_movies")

    let mostWatchlistedMovies = []
    if (!watchlistCountsError && watchlistCounts) {
      mostWatchlistedMovies = watchlistCounts
    }

    // Get recent user activity
    const recentActivity = []

    return {
      totalUsers: totalUsers || 0,
      totalMovies: totalMovies || 0,
      totalRatings: totalRatings || 0,
      totalFavorites: totalFavorites || 0,
      totalWatchlist: totalWatchlist || 0,
      newUsersThisMonth: 0,
      topRatedMovies: topRatedMovies || [],
      mostFavoritedMovies: mostFavoritedMovies || [],
      mostWatchlistedMovies: mostWatchlistedMovies || [],
      recentActivity: recentActivity || [],
    }
  } catch (error) {
    console.error("Error in analytics API:", error)
    return {
      totalUsers: 0,
      totalMovies: 0,
      totalRatings: 0,
      totalFavorites: 0,
      totalWatchlist: 0,
      newUsersThisMonth: 0,
      topRatedMovies: [],
      mostFavoritedMovies: [],
      mostWatchlistedMovies: [],
      recentActivity: [],
    }
  }
}

export async function getAdminMovieRequests(page: number, limit: number, status: string) {
  try {
    const supabase = createServerActionClient<Database>({ cookies })
    const offset = (page - 1) * limit

    let query = supabase
      .from("movie_requests")
      .select(
        `
        request_id,
        movie_title,
        director,
        release_year,
        actors,
        description,
        additional_info,
        status,
        request_date,
        user_id,
        users (
          username
        )
      `,
        { count: "exact" },
      )
      .order("request_date", { ascending: false })
      .range(offset, offset + limit - 1)

    if (status !== "all") {
      query = query.eq("status", status)
    }

    const { data, error, count } = await query

    if (error) {
      console.error("Error fetching movie requests:", error)
      throw new Error("Failed to fetch movie requests")
    }

    return {
      requests: data || [],
      totalCount: count || 0,
    }
  } catch (error) {
    console.error("Error in getAdminMovieRequests:", error)
    return {
      requests: [],
      totalCount: 0,
    }
  }
}
