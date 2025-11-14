import type React from "react"

interface RecommendedMoviesProps {
  movieIds: number[]
}

const RecommendedMovies: React.FC<RecommendedMoviesProps> = ({ movieIds }) => {
  return (
    <div>
      <h3>Recommended Movies</h3>
      <ul>
        {movieIds.map((movieId) => (
          <li key={movieId}>Movie ID: {movieId}</li>
        ))}
      </ul>
    </div>
  )
}

export { RecommendedMovies }
