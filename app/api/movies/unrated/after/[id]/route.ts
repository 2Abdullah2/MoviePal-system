import { NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { createCookieGetter } from "@/lib/api-header-utils"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const lastId = Number.parseInt(params.id)

    if (isNaN(lastId)) {
      return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 })
    }

    const cookieGetter = createCookieGetter()
    const supabase = createServerComponentClient({ cookies: cookieGetter })

    // Get the current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get movies the user has already rated
    const { data: ratedMovies, error: ratedError } = await supabase
      .from("ratings")
      .select("movie_id")
      .eq("user_id", user.id)

    if (ratedError) {
      console.error("Error fetching rated movies:", ratedError)
      return NextResponse.json({ error: "Failed to fetch rated movies" }, { status: 500 })
    }

    // Get IDs of movies the user has already rated
    const ratedMovieIds = ratedMovies.map((item) => item.movie_id)

    // Get popular movies that the user hasn't rated yet, after the last ID
    const { data: unratedMovies, error: unratedError } = await supabase
      .from("movies")
      .select("movie_id, movie_title, poster_path, release_date, vote_average")
      .order("popularity", { ascending: false })
      .gt("movie_id", lastId)
      .limit(20)

    if (unratedError) {
      console.error("Error fetching unrated movies:", unratedError)
      return NextResponse.json({ error: "Failed to fetch unrated movies" }, { status: 500 })
    }

    // Filter out movies the user has already rated
    const filteredMovies = unratedMovies.filter((movie) => !ratedMovieIds.includes(movie.movie_id))

    // Format the response
    const movies = filteredMovies.map((movie) => ({
      id: movie.movie_id,
      title: movie.movie_title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date,
      voteAverage: movie.vote_average,
    }))

    return NextResponse.json({ movies })
  } catch (error) {
    console.error("Error in unrated movies API:", error)
    return NextResponse.json({ error: "Failed to fetch unrated movies" }, { status: 500 })
  }
}
