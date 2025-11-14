-- Function to generate random decimal values between min and max
CREATE OR REPLACE FUNCTION random_decimal(min NUMERIC, max NUMERIC)
RETURNS NUMERIC AS $$
BEGIN
  RETURN round((random() * (max - min) + min)::numeric, 1);
END;
$$ LANGUAGE plpgsql;
