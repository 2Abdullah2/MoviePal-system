-- Create a function to efficiently get similar movies by genres
CREATE OR REPLACE FUNCTION get_similar_movies_by_genres(
  p_genre_ids INT[],
  p_exclude_movie_ids INT[],
  p_limit INT DEFAULT 15
)
RETURNS TABLE (
  movie_id INT,
  movie_title VARCHAR(255),
  poster_path VARCHAR(255),
  release_date DATE,
  vote_average NUMERIC(4, 3),
  genre_match_count INT
) AS $$
BEGIN
  RETURN QUERY
  WITH genre_matches AS (
    SELECT 
      mg.movie_id,
      COUNT(mg.genre_id) AS match_count
    FROM 
      movie_genres mg
    WHERE 
      mg.genre_id = ANY(p_genre_ids)
      AND NOT mg.movie_id = ANY(p_exclude_movie_ids)
    GROUP BY 
      mg.movie_id
    ORDER BY 
      match_count DESC
    LIMIT 50
  )
  SELECT 
    m.movie_id,
    m.movie_title,
    m.poster_path,
    m.release_date,
    m.vote_average,
    gm.match_count::INT AS genre_match_count
  FROM 
    genre_matches gm
    JOIN movies m ON gm.movie_id = m.movie_id
  ORDER BY 
    gm.match_count DESC,
    m.vote_average DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;
