-- Function to update movies with random affect values
CREATE OR REPLACE FUNCTION update_random_affects()
RETURNS void AS $$
BEGIN
  -- Update movies with missing or zero affect values
  UPDATE movies
  SET 
    positive_affect = ROUND((RANDOM() * 5)::numeric, 1),
    negative_affect = ROUND((RANDOM() * 5)::numeric, 1)
  WHERE 
    positive_affect IS NULL OR 
    negative_affect IS NULL OR
    positive_affect = 0 OR
    negative_affect = 0;
END;
$$ LANGUAGE plpgsql;
