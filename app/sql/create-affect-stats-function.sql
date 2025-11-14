-- Function to get statistics about movie affect values
CREATE OR REPLACE FUNCTION get_affect_stats()
RETURNS TABLE (
  total_movies BIGINT,
  movies_with_affects BIGINT,
  movies_with_zero_affects BIGINT,
  avg_positive_affect NUMERIC,
  avg_negative_affect NUMERIC,
  min_positive_affect NUMERIC,
  max_positive_affect NUMERIC,
  min_negative_affect NUMERIC,
  max_negative_affect NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::BIGINT AS total_movies,
    COUNT(*) FILTER (WHERE positive_affect IS NOT NULL AND negative_affect IS NOT NULL)::BIGINT AS movies_with_affects,
    COUNT(*) FILTER (WHERE (positive_affect = 0 OR positive_affect IS NULL) AND (negative_affect = 0 OR negative_affect IS NULL))::BIGINT AS movies_with_zero_affects,
    AVG(positive_affect) FILTER (WHERE positive_affect IS NOT NULL)::NUMERIC AS avg_positive_affect,
    AVG(negative_affect) FILTER (WHERE negative_affect IS NOT NULL)::NUMERIC AS avg_negative_affect,
    MIN(positive_affect) FILTER (WHERE positive_affect IS NOT NULL)::NUMERIC AS min_positive_affect,
    MAX(positive_affect) FILTER (WHERE positive_affect IS NOT NULL)::NUMERIC AS max_positive_affect,
    MIN(negative_affect) FILTER (WHERE negative_affect IS NOT NULL)::NUMERIC AS min_negative_affect,
    MAX(negative_affect) FILTER (WHERE negative_affect IS NOT NULL)::NUMERIC AS max_negative_affect
  FROM 
    movies;
END;
$$ LANGUAGE plpgsql;
