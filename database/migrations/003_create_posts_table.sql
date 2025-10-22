-- Create posts table
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT CHECK (length(caption) <= 280),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_address TEXT,
  venue_name TEXT,
  cloudinary_public_id TEXT,
  cloudinary_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_updated_at ON posts(updated_at DESC);

-- Enable PostGIS extension if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create spatial index for location-based queries
-- First try PostGIS, fallback to regular index if PostGIS not available
DO $$
BEGIN
  -- Try to create PostGIS spatial index
  BEGIN
    CREATE INDEX IF NOT EXISTS idx_posts_location ON posts USING GIST (
      ll_to_earth(latitude, longitude)
    ) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
  EXCEPTION WHEN OTHERS THEN
    -- Fallback to regular composite index if PostGIS not available
    CREATE INDEX IF NOT EXISTS idx_posts_location ON posts (latitude, longitude)
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
  END;
END $$;

-- Create function to find posts within radius
-- Try PostGIS first, fallback to Haversine formula
CREATE OR REPLACE FUNCTION posts_within_radius(
  lat DECIMAL,
  lng DECIMAL,
  radius_km DECIMAL DEFAULT 5
)
RETURNS SETOF posts AS $$
BEGIN
  -- Try PostGIS earth_distance function first
  BEGIN
    RETURN QUERY
    SELECT p.*
    FROM posts p
    WHERE p.latitude IS NOT NULL 
      AND p.longitude IS NOT NULL
      AND earth_distance(
        ll_to_earth(p.latitude, p.longitude),
        ll_to_earth(lat, lng)
      ) <= (radius_km * 1000); -- Convert km to meters
    RETURN;
  EXCEPTION WHEN OTHERS THEN
    -- Fallback to Haversine formula if PostGIS not available
    RETURN QUERY
    SELECT p.*
    FROM posts p
    WHERE p.latitude IS NOT NULL 
      AND p.longitude IS NOT NULL
      AND (
        6371 * acos(
          cos(radians(lat)) * 
          cos(radians(p.latitude)) * 
          cos(radians(p.longitude) - radians(lng)) + 
          sin(radians(lat)) * 
          sin(radians(p.latitude))
        )
      ) <= radius_km;
  END;
END;
$$ LANGUAGE plpgsql;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies

-- Policy: Users can view all posts
CREATE POLICY "Posts are viewable by everyone" ON posts
  FOR SELECT USING (true);

-- Policy: Users can insert their own posts
CREATE POLICY "Users can insert their own posts" ON posts
  FOR INSERT WITH CHECK (auth.uid() = author_id);

-- Policy: Users can update their own posts
CREATE POLICY "Users can update their own posts" ON posts
  FOR UPDATE USING (auth.uid() = author_id);

-- Policy: Users can delete their own posts
CREATE POLICY "Users can delete their own posts" ON posts
  FOR DELETE USING (auth.uid() = author_id);

-- Grant permissions
GRANT ALL ON posts TO authenticated;
GRANT SELECT ON posts TO anon;