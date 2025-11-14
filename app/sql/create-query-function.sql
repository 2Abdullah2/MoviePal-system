-- Function to execute a SQL query and return the results
CREATE OR REPLACE FUNCTION query(sql_query TEXT)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  -- Only allow SELECT queries
  IF sql_query ILIKE 'SELECT%' THEN
    EXECUTE sql_query INTO result;
    RETURN result;
  ELSE
    RAISE EXCEPTION 'Only SELECT queries are allowed';
  END IF;
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
