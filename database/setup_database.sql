-- FoodLoop Database Setup Script
-- Run this entire script in your Supabase SQL Editor

-- =============================================================================
-- 1. ENABLE EXTENSIONS
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create custom types
DO $$ BEGIN
    CREATE TYPE user_type_enum AS ENUM ('regular', 'vendor');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================================================
-- 2. CREATE USERS TABLES
-- =============================================================================

-- Create users table (references Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR UNIQUE NOT NULL,
  display_name VARCHAR NOT NULL,
  avatar_url TEXT,
  user_type user_type_enum DEFAULT 'regular',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create vendor profiles table
CREATE TABLE IF NOT EXISTS vendor_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  contact_phone VARCHAR,
  contact_email VARCHAR,
  website_url TEXT,
  menu_highlights TEXT[],
  delivery_links JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- 3. CREATE POSTS TABLE
-- =============================================================================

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

-- =============================================================================
-- 4. CREATE SOCIAL INTERACTION TABLES
-- =============================================================================

-- Create likes table
CREATE TABLE IF NOT EXISTS likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL CHECK (length(content) <= 150 AND length(content) > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create follows table
CREATE TABLE IF NOT EXISTS follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- Create saved_posts table
CREATE TABLE IF NOT EXISTS saved_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- =============================================================================
-- 5. CREATE INDEXES
-- =============================================================================

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_user_type ON users(user_type);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);

-- Vendor profiles indexes
CREATE INDEX IF NOT EXISTS idx_vendor_profiles_location ON vendor_profiles(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_vendor_profiles_business_name ON vendor_profiles(business_name);

-- Posts indexes
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_updated_at ON posts(updated_at DESC);

-- Location index (with PostGIS fallback)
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

-- Social interaction indexes
CREATE INDEX IF NOT EXISTS idx_likes_user_id ON likes(user_id);
CREATE INDEX IF NOT EXISTS idx_likes_post_id ON likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_created_at ON likes(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id);
CREATE INDEX IF NOT EXISTS idx_follows_created_at ON follows(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_posts_user_id ON saved_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_posts_post_id ON saved_posts(post_id);
CREATE INDEX IF NOT EXISTS idx_saved_posts_created_at ON saved_posts(created_at DESC);

-- =============================================================================
-- 6. CREATE FUNCTIONS
-- =============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to find posts within radius (with PostGIS fallback)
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

-- Engagement count functions
CREATE OR REPLACE FUNCTION get_post_like_count(post_uuid UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM likes WHERE post_id = post_uuid);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_post_comment_count(post_uuid UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM comments WHERE post_id = post_uuid);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_user_follower_count(user_uuid UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM follows WHERE following_id = user_uuid);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_user_following_count(user_uuid UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM follows WHERE follower_id = user_uuid);
END;
$$ LANGUAGE plpgsql;

-- User interaction check functions
CREATE OR REPLACE FUNCTION user_likes_post(user_uuid UUID, post_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(SELECT 1 FROM likes WHERE user_id = user_uuid AND post_id = post_uuid);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION user_saved_post(user_uuid UUID, post_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(SELECT 1 FROM saved_posts WHERE user_id = user_uuid AND post_id = post_uuid);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION user_follows_user(follower_uuid UUID, following_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(SELECT 1 FROM follows WHERE follower_id = follower_uuid AND following_id = following_uuid);
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 7. CREATE TRIGGERS
-- =============================================================================

-- Update triggers
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vendor_profiles_updated_at
  BEFORE UPDATE ON vendor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON comments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- 8. ENABLE ROW LEVEL SECURITY
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_posts ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 9. CREATE RLS POLICIES
-- =============================================================================

-- Users policies
CREATE POLICY "Users are viewable by everyone" ON users
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Vendor profiles policies
CREATE POLICY "Vendor profiles are viewable by everyone" ON vendor_profiles
  FOR SELECT USING (true);

CREATE POLICY "Vendors can manage their own profile" ON vendor_profiles
  FOR ALL USING (auth.uid() = user_id);

-- Posts policies
CREATE POLICY "Posts are viewable by everyone" ON posts
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own posts" ON posts
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update their own posts" ON posts
  FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Users can delete their own posts" ON posts
  FOR DELETE USING (auth.uid() = author_id);

-- Likes policies
CREATE POLICY "Likes are viewable by everyone" ON likes
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own likes" ON likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own likes" ON likes
  FOR DELETE USING (auth.uid() = user_id);

-- Comments policies
CREATE POLICY "Comments are viewable by everyone" ON comments
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own comments" ON comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments" ON comments
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments" ON comments
  FOR DELETE USING (auth.uid() = user_id);

-- Follows policies
CREATE POLICY "Follows are viewable by everyone" ON follows
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own follows" ON follows
  FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can delete their own follows" ON follows
  FOR DELETE USING (auth.uid() = follower_id);

-- Saved posts policies
CREATE POLICY "Users can view their own saved posts" ON saved_posts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own saved posts" ON saved_posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved posts" ON saved_posts
  FOR DELETE USING (auth.uid() = user_id);

-- =============================================================================
-- 10. GRANT PERMISSIONS
-- =============================================================================

-- Grant permissions to authenticated users
GRANT ALL ON users TO authenticated;
GRANT SELECT ON users TO anon;

GRANT ALL ON vendor_profiles TO authenticated;
GRANT SELECT ON vendor_profiles TO anon;

GRANT ALL ON posts TO authenticated;
GRANT SELECT ON posts TO anon;

GRANT ALL ON likes TO authenticated;
GRANT SELECT ON likes TO anon;

GRANT ALL ON comments TO authenticated;
GRANT SELECT ON comments TO anon;

GRANT ALL ON follows TO authenticated;
GRANT SELECT ON follows TO anon;

GRANT ALL ON saved_posts TO authenticated;

-- =============================================================================
-- SETUP COMPLETE
-- =============================================================================

-- If you see this message, the database setup was successful!
SELECT 'FoodLoop database setup completed successfully!' as status;