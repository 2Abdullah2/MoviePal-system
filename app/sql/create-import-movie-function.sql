-- Function to safely import a movie and related data
CREATE OR REPLACE FUNCTION import_movie(
  p_movie_title VARCHAR(255),
  p_actors TEXT,
  p_director VARCHAR(100),
  p_genres TEXT,
  p_keywords TEXT,
  p_overview TEXT,
  p_positive_affect NUMERIC(5, 2),
  p_negative_affect NUMERIC(5, 2),
  p_original_language VARCHAR(10),
  p_popularity NUMERIC(10, 3),
  p_poster_path VARCHAR(255),
  p_release_date DATE,
  p_vote_average NUMERIC(4, 3),
  p_vote_count INTEGER
)
RETURNS INTEGER AS $$
DECLARE
  movie_id_var INTEGER;
  director_id_var INTEGER;
  genre_id_var INTEGER;
  keyword_id_var INTEGER;
  actor_id_var INTEGER;
  genre_name TEXT;
  keyword_name TEXT;
  actor_name TEXT;
BEGIN
  -- Check if the movie already exists
  SELECT movie_id INTO movie_id_var FROM movies WHERE movie_title = p_movie_title;
  IF movie_id_var IS NOT NULL THEN
    RAISE NOTICE 'Movie % already exists with ID %', p_movie_title, movie_id_var;
    RETURN movie_id_var;
  END IF;

  -- Insert the movie
  INSERT INTO movies (
    movie_title, overview, poster_path, release_date, original_language,
    popularity, vote_average, vote_count, positive_affect, negative_affect
  ) VALUES (
    p_movie_title, p_overview, p_poster_path, p_release_date, p_original_language,
    COALESCE(p_popularity, 0), COALESCE(p_vote_average, 0), COALESCE(p_vote_count, 0), 
    COALESCE(p_positive_affect, 10), COALESCE(p_negative_affect, 10)
  ) RETURNING movie_id INTO movie_id_var;

  -- Handle director
  IF p_director IS NOT NULL AND p_director <> '' THEN
    SELECT director_id INTO director_id_var FROM directors WHERE director_name = p_director;
    IF director_id_var IS NULL THEN
      INSERT INTO directors (director_name) VALUES (p_director) RETURNING director_id INTO director_id_var;
    END IF;
    INSERT INTO movie_directors (movie_id, director_id) VALUES (movie_id_var, director_id_var);
  END IF;

  -- Handle genres
  IF p_genres IS NOT NULL AND p_genres <> '' THEN
    FOR genre_name IN SELECT unnest(string_to_array(p_genres, ',')) LOOP
      genre_name := trim(genre_name);
      SELECT genre_id INTO genre_id_var FROM genres WHERE genre_name = genre_name;
      IF genre_id_var IS NULL THEN
        INSERT INTO genres (genre_name) VALUES (genre_name) RETURNING genre_id INTO genre_id_var;
      END IF;
      INSERT INTO movie_genres (movie_id, genre_id) VALUES (movie_id_var, genre_id_var);
    END LOOP;
  END IF;

  -- Handle keywords
  IF p_keywords IS NOT NULL AND p_keywords <> '' THEN
    FOR keyword_name IN SELECT unnest(string_to_array(p_keywords, ',')) LOOP
      keyword_name := trim(keyword_name);
      SELECT keyword_id INTO keyword_id_var FROM keywords WHERE keyword_name = keyword_name;
      IF keyword_id_var IS NULL THEN
        INSERT INTO keywords (keyword_name) VALUES (keyword_name) RETURNING keyword_id INTO keyword_id_var;
      END IF;
      INSERT INTO movie_keywords (movie_id, keyword_id) VALUES (movie_id_var, keyword_id_var);
    END LOOP;
  END IF;

  -- Handle actors
  IF p_actors IS NOT NULL AND p_actors <> '' THEN
    FOR actor_name IN SELECT unnest(string_to_array(p_actors, ',')) LOOP
      actor_name := trim(actor_name);
      SELECT actor_id INTO actor_id_var FROM actors WHERE actor_name = actor_name;
      IF actor_id_var IS NULL THEN
        INSERT INTO actors (actor_name) VALUES (actor_name) RETURNING actor_id INTO actor_id_var;
      END IF;
      INSERT INTO movie_actors (movie_id, actor_id) VALUES (movie_id_var, actor_id_var);
    END LOOP;
  END IF;

  RETURN movie_id_var;
END;
$$ LANGUAGE plpgsql;
