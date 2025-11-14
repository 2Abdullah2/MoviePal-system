-- Function to get most favorited movies
CREATE OR REPLACE FUNCTION get_most_favorited_movies()
RETURNS TABLE (
  movie_id INT,
  movie_title TEXT,
  favorite_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    m.movie_id,
    m.movie_title,
    COUNT(f.favorite_id) AS favorite_count
  FROM 
    movies m
  JOIN 
    favorites f ON m.movie_id = f.movie_id
  GROUP BY 
    m.movie_id, m.movie_title
  ORDER BY 
    favorite_count DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get most watchlisted movies
CREATE OR REPLACE FUNCTION get_most_watchlisted_movies()
RETURNS TABLE (
  movie_id INT,
  movie_title TEXT,
  watchlist_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    m.movie_id,
    m.movie_title,
    COUNT(w.watchlist_id) AS watchlist_count
  FROM 
    movies m
  JOIN 
    watchlist w ON m.movie_id = w.movie_id
  GROUP BY 
    m.movie_id, m.movie_title
  ORDER BY 
    watchlist_count DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get recent user activity
CREATE OR REPLACE FUNCTION get_recent_user_activity()
RETURNS TABLE (
  type TEXT,
  username TEXT,
  movie_title TEXT,
  date TIMESTAMP
) AS $$
BEGIN
  -- Get recent ratings
  RETURN QUERY
  SELECT 
    'rating' AS type,
    u.username,
    m.movie_title,
    r.date_rated AS date
  FROM 
    ratings r
  JOIN 
    users u ON r.user_id = u.user_id
  JOIN 
    movies m ON r.movie_id = m.movie_id
  ORDER BY 
    r.date_rated DESC
  LIMIT 5;
  
  -- Union with recent favorites
  RETURN QUERY
  SELECT 
    'favorite' AS type,
    u.username,
    m.movie_title,
    f.date_added AS date
  FROM 
    favorites f
  JOIN 
    users u ON f.user_id = u.user_id
  JOIN 
    movies m ON f.movie_id = m.movie_id
  ORDER BY 
    f.date_added DESC
  LIMIT 5;
  
  -- Union with recent watchlist additions
  RETURN QUERY
  SELECT 
    'watchlist' AS type,
    u.username,
    m.movie_title,
    w.date_added AS date
  FROM 
    watchlist w
  JOIN 
    users u ON w.user_id = u.user_id
  JOIN 
    movies m ON w.movie_id = m.movie_id
  ORDER BY 
    w.date_added DESC
  LIMIT 5;
END;
$$ LANGUAGE plpgsql;
