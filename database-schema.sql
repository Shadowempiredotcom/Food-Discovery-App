-- FoodLoop Social Food Discovery App Database Schema
-- Copy and paste this entire script into your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Create custom types (drop and recreate if exists)
DROP TYPE IF EXISTS user_type_enum CASCADE;
CREATE TYPE user_type_enum AS ENUM ('regular', 'vendor');

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  username VARCHAR UNIQUE NOT NULL,
  display_name VARCHAR NOT NULL,
  avatar_url TEXT,
  user_type user_type_enum DEFAULT 'regular',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Vendor profiles table
CREATE TABLE vendor_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  contact_phone VARCHAR,
  contact_email VARCHAR,
  website_url TEXT,
  menu_highlights TEXT[],
  delivery_links JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Posts table
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_address TEXT,
  venue_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Likes table
CREATE TABLE likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- Comments table
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL CHECK (length(content) <= 150 AND length(content) > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Follows table
CREATE TABLE follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- Saved posts table
CREATE TABLE saved_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_user_type ON users(user_type);
CREATE INDEX idx_users_created_at ON users(created_at DESC);

CREATE INDEX idx_vendor_profiles_location ON vendor_profiles USING GIST (
  ll_to_earth(latitude, longitude)
);
CREATE INDEX idx_vendor_profiles_business_name ON vendor_profiles(business_name);

CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_posts_location ON posts USING GIST (
  ll_to_earth(latitude, longitude)
) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX idx_likes_user_id ON likes(user_id);
CREATE INDEX idx_likes_post_id ON likes(post_id);
CREATE INDEX idx_likes_created_at ON likes(created_at DESC);

CREATE INDEX idx_comments_user_id ON comments(user_id);
CREATE INDEX idx_comments_post_id ON comments(post_id);
CREATE INDEX idx_comments_created_at ON comments(created_at DESC);

CREATE INDEX idx_follows_follower_id ON follows(follower_id);
CREATE INDEX idx_follows_following_id ON follows(following_id);
CREATE INDEX idx_follows_created_at ON follows(created_at DESC);

CREATE INDEX idx_saved_posts_user_id ON saved_posts(user_id);
CREATE INDEX idx_saved_posts_post_id ON saved_posts(post_id);
CREATE INDEX idx_saved_posts_created_at ON saved_posts(created_at DESC);

-- Create functions for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vendor_profiles_updated_at BEFORE UPDATE ON vendor_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create views for commonly used data with aggregations
CREATE VIEW user_profiles AS
SELECT 
    u.*,
    COALESCE(follower_counts.count, 0) as follower_count,
    COALESCE(following_counts.count, 0) as following_count,
    COALESCE(post_counts.count, 0) as posts_count
FROM users u
LEFT JOIN (
    SELECT following_id, COUNT(*) as count
    FROM follows
    GROUP BY following_id
) follower_counts ON u.id = follower_counts.following_id
LEFT JOIN (
    SELECT follower_id, COUNT(*) as count
    FROM follows
    GROUP BY follower_id
) following_counts ON u.id = following_counts.follower_id
LEFT JOIN (
    SELECT author_id, COUNT(*) as count
    FROM posts
    GROUP BY author_id
) post_counts ON u.id = post_counts.author_id;

-- Create view for posts with engagement metrics
CREATE VIEW posts_with_engagement AS
SELECT 
    p.*,
    u.username as author_username,
    u.display_name as author_display_name,
    u.avatar_url as author_avatar_url,
    u.user_type as author_user_type,
    COALESCE(like_counts.count, 0) as like_count,
    COALESCE(comment_counts.count, 0) as comment_count
FROM posts p
JOIN users u ON p.author_id = u.id
LEFT JOIN (
    SELECT post_id, COUNT(*) as count
    FROM likes
    GROUP BY post_id
) like_counts ON p.id = like_counts.post_id
LEFT JOIN (
    SELECT post_id, COUNT(*) as count
    FROM comments
    GROUP BY post_id
) comment_counts ON p.id = comment_counts.post_id;

-- Function to calculate distance between two points (in kilometers)
CREATE OR REPLACE FUNCTION calculate_distance(
    lat1 DECIMAL, lon1 DECIMAL, 
    lat2 DECIMAL, lon2 DECIMAL
) RETURNS DECIMAL AS $$
BEGIN
    RETURN earth_distance(
        ll_to_earth(lat1, lon1),
        ll_to_earth(lat2, lon2)
    ) / 1000; -- Convert meters to kilometers
END;
$$ LANGUAGE plpgsql;

-- Function to get nearby posts
CREATE OR REPLACE FUNCTION get_nearby_posts(
    user_lat DECIMAL,
    user_lon DECIMAL,
    radius_km DECIMAL DEFAULT 5,
    limit_count INTEGER DEFAULT 20,
    offset_count INTEGER DEFAULT 0
) RETURNS TABLE (
    id UUID,
    author_id UUID,
    image_url TEXT,
    caption TEXT,
    latitude DECIMAL,
    longitude DECIMAL,
    location_address TEXT,
    venue_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    author_username VARCHAR,
    author_display_name VARCHAR,
    author_avatar_url TEXT,
    author_user_type user_type_enum,
    like_count BIGINT,
    comment_count BIGINT,
    distance_km DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pwe.id,
        pwe.author_id,
        pwe.image_url,
        pwe.caption,
        pwe.latitude,
        pwe.longitude,
        pwe.location_address,
        pwe.venue_name,
        pwe.created_at,
        pwe.author_username,
        pwe.author_display_name,
        pwe.author_avatar_url,
        pwe.author_user_type,
        pwe.like_count,
        pwe.comment_count,
        calculate_distance(user_lat, user_lon, pwe.latitude, pwe.longitude) as distance_km
    FROM posts_with_engagement pwe
    WHERE pwe.latitude IS NOT NULL 
        AND pwe.longitude IS NOT NULL
        AND earth_distance(
            ll_to_earth(user_lat, user_lon),
            ll_to_earth(pwe.latitude, pwe.longitude)
        ) <= (radius_km * 1000) -- Convert km to meters
    ORDER BY pwe.created_at DESC
    LIMIT limit_count
    OFFSET offset_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get trending posts (last 24 hours with high engagement)
CREATE OR REPLACE FUNCTION get_trending_posts(
    limit_count INTEGER DEFAULT 20,
    offset_count INTEGER DEFAULT 0
) RETURNS TABLE (
    id UUID,
    author_id UUID,
    image_url TEXT,
    caption TEXT,
    latitude DECIMAL,
    longitude DECIMAL,
    location_address TEXT,
    venue_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    author_username VARCHAR,
    author_display_name VARCHAR,
    author_avatar_url TEXT,
    author_user_type user_type_enum,
    like_count BIGINT,
    comment_count BIGINT,
    trending_score DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pwe.id,
        pwe.author_id,
        pwe.image_url,
        pwe.caption,
        pwe.latitude,
        pwe.longitude,
        pwe.location_address,
        pwe.venue_name,
        pwe.created_at,
        pwe.author_username,
        pwe.author_display_name,
        pwe.author_avatar_url,
        pwe.author_user_type,
        pwe.like_count,
        pwe.comment_count,
        -- Trending score: engagement divided by hours since creation
        CASE 
            WHEN EXTRACT(EPOCH FROM (NOW() - pwe.created_at)) / 3600 > 0 
            THEN (pwe.like_count + pwe.comment_count * 2)::DECIMAL / 
                 (EXTRACT(EPOCH FROM (NOW() - pwe.created_at)) / 3600)
            ELSE (pwe.like_count + pwe.comment_count * 2)::DECIMAL
        END as trending_score
    FROM posts_with_engagement pwe
    WHERE pwe.created_at >= NOW() - INTERVAL '24 hours'
    ORDER BY trending_score DESC, pwe.created_at DESC
    LIMIT limit_count
    OFFSET offset_count;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security (RLS) Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_posts ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view all profiles" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- Vendor profiles policies
CREATE POLICY "Anyone can view vendor profiles" ON vendor_profiles FOR SELECT USING (true);
CREATE POLICY "Vendors can update own profile" ON vendor_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Vendors can insert own profile" ON vendor_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Posts policies
CREATE POLICY "Anyone can view posts" ON posts FOR SELECT USING (true);
CREATE POLICY "Users can insert own posts" ON posts FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Users can update own posts" ON posts FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "Users can delete own posts" ON posts FOR DELETE USING (auth.uid() = author_id);

-- Likes policies
CREATE POLICY "Anyone can view likes" ON likes FOR SELECT USING (true);
CREATE POLICY "Users can manage own likes" ON likes FOR ALL USING (auth.uid() = user_id);

-- Comments policies
CREATE POLICY "Anyone can view comments" ON comments FOR SELECT USING (true);
CREATE POLICY "Users can insert comments" ON comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own comments" ON comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON comments FOR DELETE USING (auth.uid() = user_id);

-- Follows policies
CREATE POLICY "Anyone can view follows" ON follows FOR SELECT USING (true);
CREATE POLICY "Users can manage own follows" ON follows FOR ALL USING (auth.uid() = follower_id);

-- Saved posts policies
CREATE POLICY "Users can view own saved posts" ON saved_posts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own saved posts" ON saved_posts FOR ALL USING (auth.uid() = user_id);

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO users (id, email, username, display_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Insert some sample data for testing (optional)
-- Uncomment the following lines if you want sample data

/*
-- Sample users
INSERT INTO users (id, email, username, display_name, user_type) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'john@example.com', 'john_foodie', 'John Doe', 'regular'),
('550e8400-e29b-41d4-a716-446655440002', 'pizza_palace@example.com', 'pizza_palace', 'Pizza Palace', 'vendor'),
('550e8400-e29b-41d4-a716-446655440003', 'sarah@example.com', 'sarah_eats', 'Sarah Johnson', 'regular');

-- Sample vendor profile
INSERT INTO vendor_profiles (user_id, business_name, address, latitude, longitude, contact_phone, menu_highlights) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'Pizza Palace', '123 Main St, New York, NY', 40.7128, -74.0060, '+1-555-0123', ARRAY['Margherita Pizza', 'Pepperoni Pizza', 'Garlic Bread']);

-- Sample posts
INSERT INTO posts (author_id, image_url, caption, latitude, longitude, location_address) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'https://example.com/pizza1.jpg', 'Amazing pizza at Pizza Palace! 🍕', 40.7128, -74.0060, '123 Main St, New York, NY'),
('550e8400-e29b-41d4-a716-446655440002', 'https://example.com/pizza2.jpg', 'Fresh out of the oven! Our signature Margherita', 40.7128, -74.0060, '123 Main St, New York, NY');
*/