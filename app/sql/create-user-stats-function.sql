-- Create a function to get user's top genres
CREATE OR REPLACE FUNCTION get_user_top_genres(user_id_param UUID)
RETURNS TABLE (
  genre_name TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    g.genre_name,
    COUNT(mg.movie_id) AS count
  FROM 
    ratings r
  JOIN 
    movie_genres mg ON r.movie_id = mg.movie_id
  JOIN 
    genres g ON mg.genre_id = g.genre_id
  WHERE 
    r.user_id = user_id_param
  GROUP BY 
    g.genre_name
  ORDER BY 
    count DESC;
END;
$$ LANGUAGE plpgsql;

-- Create a function to get user's top directors
CREATE OR REPLACE FUNCTION get_user_top_directors(user_id_param UUID)
RETURNS TABLE (
  director_name TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    d.director_name,
    COUNT(md.movie_id) AS count
  FROM 
    ratings r
  JOIN 
    movie_directors md ON r.movie_id = md.movie_id
  JOIN 
    directors d ON md.director_id = d.director_id
  WHERE 
    r.user_id = user_id_param
  GROUP BY 
    d.director_name
  ORDER BY 
    count DESC;
END;
$$ LANGUAGE plpgsql;

-- Create a function to get user's top actors
CREATE OR REPLACE FUNCTION get_user_top_actors(user_id_param UUID)
RETURNS TABLE (
  actor_name TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.actor_name,
    COUNT(ma.movie_id) AS count
  FROM 
    ratings r
  JOIN 
    movie_actors ma ON r.movie_id = ma.movie_id
  JOIN 
    actors a ON ma.actor_id = a.actor_id
  WHERE 
    r.user_id = user_id_param
  GROUP BY 
    a.actor_name
  ORDER BY 
    count DESC;
END;
$$ LANGUAGE plpgsql;

-- Create a function to get all user stats in one call
CREATE OR REPLACE FUNCTION get_user_stats(user_id_param UUID)
RETURNS TABLE (
  movies_watched BIGINT,
  movies_in_favorites BIGINT,
  movies_in_watchlist BIGINT,
  top_genres JSON,
  top_directors JSON,
  top_actors JSON
) AS $$
DECLARE
  watched BIGINT;
  favorites BIGINT;
  watchlist BIGINT;
  genres JSON;
  directors JSON;
  actors JSON;
BEGIN
  -- Count movies watched (rated)
  SELECT COUNT(*) INTO watched FROM ratings WHERE user_id = user_id_param;
  
  -- Count movies in favorites
  SELECT COUNT(*) INTO favorites FROM favorites WHERE user_id = user_id_param;
  
  -- Count movies in watchlist
  SELECT COUNT(*) INTO watchlist FROM watchlist WHERE user_id = user_id_param;
  
  -- Get top genres
  SELECT json_agg(t) INTO genres FROM (
    SELECT * FROM get_user_top_genres(user_id_param) LIMIT 5
  ) t;
  
  -- Get top directors
  SELECT json_agg(t) INTO directors FROM (
    SELECT * FROM get_user_top_directors(user_id_param) LIMIT 5
  ) t;
  
  -- Get top actors
  SELECT json_agg(t) INTO actors FROM (
    SELECT * FROM get_user_top_actors(user_id_param) LIMIT 5
  ) t;
  
  RETURN QUERY SELECT 
    watched, 
    favorites, 
    watchlist, 
    COALESCE(genres, '[]'::json), 
    COALESCE(directors, '[]'::json), 
    COALESCE(actors, '[]'::json);
END;
$$ LANGUAGE plpgsql;
