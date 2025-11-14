-- Create mood_feedback table to store user feedback on movie mood values
CREATE TABLE IF NOT EXISTS mood_feedback (
  feedback_id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  movie_id INTEGER NOT NULL REFERENCES movies(movie_id) ON DELETE CASCADE,
  positive_affect NUMERIC(5, 2) NOT NULL,
  negative_affect NUMERIC(5, 2) NOT NULL,
  feedback_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes TEXT,
  UNIQUE(user_id, movie_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_mood_feedback_user_id ON mood_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_mood_feedback_movie_id ON mood_feedback(movie_id);
CREATE INDEX IF NOT EXISTS idx_mood_feedback_status ON mood_feedback(status);

-- Create function to update movie affects based on feedback
CREATE OR REPLACE FUNCTION update_movie_affects(
  p_movie_id INTEGER,
  p_positive_affect NUMERIC,
  p_negative_affect NUMERIC,
  p_weight NUMERIC DEFAULT 0.3
)
RETURNS VOID AS $$
DECLARE
  current_positive NUMERIC;
  current_negative NUMERIC;
BEGIN
  -- Get current affect values
  SELECT positive_affect, negative_affect 
  INTO current_positive, current_negative
  FROM movies
  WHERE movie_id = p_movie_id;
  
  -- Update with weighted average
  UPDATE movies
  SET 
    positive_affect = (current_positive * (1 - p_weight)) + (p_positive_affect * p_weight),
    negative_affect = (current_negative * (1 - p_weight)) + (p_negative_affect * p_weight),
    last_updated = NOW()
  WHERE movie_id = p_movie_id;
END;
$$ LANGUAGE plpgsql;
