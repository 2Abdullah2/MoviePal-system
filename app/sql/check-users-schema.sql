-- This will show the structure of your users table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'users';
