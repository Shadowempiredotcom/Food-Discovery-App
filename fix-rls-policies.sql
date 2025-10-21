-- Fix RLS Policies for FoodLoop App
-- Run this script if tables show as "unrestricted"

-- First, let's check if RLS is enabled (should return true for all tables)
-- You can run this to verify:
-- SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE tablename IN ('users', 'posts', 'likes', 'comments', 'follows', 'saved_posts', 'vendor_profiles');

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Users can view all profiles" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Anyone can view vendor profiles" ON vendor_profiles;
DROP POLICY IF EXISTS "Vendors can update own profile" ON vendor_profiles;
DROP POLICY IF EXISTS "Vendors can insert own profile" ON vendor_profiles;
DROP POLICY IF EXISTS "Anyone can view posts" ON posts;
DROP POLICY IF EXISTS "Users can insert own posts" ON posts;
DROP POLICY IF EXISTS "Users can update own posts" ON posts;
DROP POLICY IF EXISTS "Users can delete own posts" ON posts;
DROP POLICY IF EXISTS "Anyone can view likes" ON likes;
DROP POLICY IF EXISTS "Users can manage own likes" ON likes;
DROP POLICY IF EXISTS "Anyone can view comments" ON comments;
DROP POLICY IF EXISTS "Users can insert comments" ON comments;
DROP POLICY IF EXISTS "Users can update own comments" ON comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON comments;
DROP POLICY IF EXISTS "Anyone can view follows" ON follows;
DROP POLICY IF EXISTS "Users can manage own follows" ON follows;
DROP POLICY IF EXISTS "Users can view own saved posts" ON saved_posts;
DROP POLICY IF EXISTS "Users can manage own saved posts" ON saved_posts;

-- Recreate policies with proper authentication checks

-- Users table policies
CREATE POLICY "Enable read access for all users" ON users
    FOR SELECT USING (true);

CREATE POLICY "Enable users to update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Enable users to insert own profile" ON users
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Vendor profiles policies
CREATE POLICY "Enable read access for all vendor profiles" ON vendor_profiles
    FOR SELECT USING (true);

CREATE POLICY "Enable vendors to insert own profile" ON vendor_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable vendors to update own profile" ON vendor_profiles
    FOR UPDATE USING (auth.uid() = user_id);

-- Posts policies
CREATE POLICY "Enable read access for all posts" ON posts
    FOR SELECT USING (true);

CREATE POLICY "Enable users to insert own posts" ON posts
    FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Enable users to update own posts" ON posts
    FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Enable users to delete own posts" ON posts
    FOR DELETE USING (auth.uid() = author_id);

-- Likes policies
CREATE POLICY "Enable read access for all likes" ON likes
    FOR SELECT USING (true);

CREATE POLICY "Enable users to insert own likes" ON likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable users to delete own likes" ON likes
    FOR DELETE USING (auth.uid() = user_id);

-- Comments policies
CREATE POLICY "Enable read access for all comments" ON comments
    FOR SELECT USING (true);

CREATE POLICY "Enable users to insert comments" ON comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable users to update own comments" ON comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Enable users to delete own comments" ON comments
    FOR DELETE USING (auth.uid() = user_id);

-- Follows policies
CREATE POLICY "Enable read access for all follows" ON follows
    FOR SELECT USING (true);

CREATE POLICY "Enable users to insert follows" ON follows
    FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Enable users to delete own follows" ON follows
    FOR DELETE USING (auth.uid() = follower_id);

-- Saved posts policies
CREATE POLICY "Enable users to read own saved posts" ON saved_posts
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Enable users to insert own saved posts" ON saved_posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable users to delete own saved posts" ON saved_posts
    FOR DELETE USING (auth.uid() = user_id);

-- Grant necessary permissions to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant read access to anonymous users for public data
GRANT SELECT ON users TO anon;
GRANT SELECT ON vendor_profiles TO anon;
GRANT SELECT ON posts TO anon;
GRANT SELECT ON likes TO anon;
GRANT SELECT ON comments TO anon;
GRANT SELECT ON follows TO anon;