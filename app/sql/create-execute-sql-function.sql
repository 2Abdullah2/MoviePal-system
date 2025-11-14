-- Function to execute SQL safely (limited to specific operations)
CREATE OR REPLACE FUNCTION execute_sql(query TEXT)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  -- Only allow certain operations
  IF query ILIKE '%update_random_affects%' OR 
     query ILIKE '%get_affect_stats%' OR
     query ILIKE 'SELECT%'
  THEN
    EXECUTE query INTO result;
    RETURN result;
  ELSE
    RAISE EXCEPTION 'Only select queries and specific functions are allowed';
  END IF;
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
