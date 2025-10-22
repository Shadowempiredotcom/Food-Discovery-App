-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create custom types
DO $$ BEGIN
    CREATE TYPE user_type_enum AS ENUM ('regular', 'vendor');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;