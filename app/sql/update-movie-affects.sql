-- Update movies with missing affect values
-- This will set random affect values for movies that don't have them
UPDATE movies
SET 
  positive_affect = ROUND((RANDOM() * 5)::numeric, 1),
  negative_affect = ROUND((RANDOM() * 5)::numeric, 1)
WHERE 
  positive_affect IS NULL OR 
  negative_affect IS NULL OR
  positive_affect = 0 OR
  negative_affect = 0;

-- Verify the update
SELECT 
  COUNT(*) AS total_movies,
  COUNT(*) FILTER (WHERE positive_affect IS NOT NULL AND negative_affect IS NOT NULL) AS movies_with_affects,
  COUNT(*) FILTER (WHERE positive_affect IS NULL OR negative_affect IS NULL) AS movies_missing_affects,
  COUNT(*) FILTER (WHERE positive_affect = 0 OR negative_affect = 0) AS movies_with_zero_affects
FROM movies;
