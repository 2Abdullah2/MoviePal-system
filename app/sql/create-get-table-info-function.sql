-- Function to get table information
CREATE OR REPLACE FUNCTION get_table_info(table_name text)
RETURNS TABLE (
  column_name text,
  data_type text,
  is_nullable text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    columns.column_name::text,
    columns.data_type::text,
    columns.is_nullable::text
  FROM 
    information_schema.columns
  WHERE 
    table_name = $1
  ORDER BY 
    ordinal_position;
END;
$$ LANGUAGE plpgsql;
