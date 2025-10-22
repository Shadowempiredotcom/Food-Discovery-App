import { supabase } from './supabase';
import { FoodPost, SavedPost } from '../types';
import { PostService } from './postService';

export interface SavedPostWithPost {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
  post: FoodPost | null; // null if original post was deleted
}

export interface SavedPostsQueryOptions {
  limit?: number;
  offset?: number;
  includeDeleted?: boolean;
}

export class SavedPostsService {
  /**
   * Get user's saved posts with full post data
   */
  static async getUserSavedPosts(
    userId: string,
    options: SavedPostsQueryOptions = {}
  ): Promise<{ savedPosts: SavedPostWithPost[]; hasMore: boolean; total: number }> {
    const { limit = 20, offset = 0, includeDeleted = true } = options;

    try {
      let query = supabase
        .from('saved_posts')
        .select(`
          *,
          post:posts!saved_posts_post_id_fkey (
            *,
            author:users!posts_author_id_fkey (
              id,
              username,
              display_name,
              avatar_url,
              user_type,
              created_at,
              updated_at
            ),
            like_count:likes(count),
            comment_count:comments(count),
            is_liked:likes!left(user_id),
            is_saved:saved_posts!left(user_id)
          )
        `, { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        throw new Error(`Failed to get saved posts: ${error.message}`);
      }

      // Transform the data and handle deleted posts
      const savedPosts: SavedPostWithPost[] = (data || []).map(savedPost => {
        let transformedPost: FoodPost | null = null;
        
        if (savedPost.post) {
          // Post still exists, transform it
          transformedPost = PostService.transformPostData(savedPost.post, userId);
        }
        // If post is null, it means the original post was deleted

        return {
          id: savedPost.id,
          user_id: savedPost.user_id,
          post_id: savedPost.post_id,
          created_at: savedPost.created_at,
          post: transformedPost,
        };
      });

      // Filter out deleted posts if requested
      const filteredSavedPosts = includeDeleted 
        ? savedPosts 
        : savedPosts.filter(sp => sp.post !== null);

      const hasMore = (count || 0) > offset + limit;

      return {
        savedPosts: filteredSavedPosts,
        hasMore,
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting saved posts:', error);
      throw error;
    }
  }

  /**
   * Get saved posts count for a user
   */
  static async getSavedPostsCount(userId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('saved_posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (error) {
        throw new Error(`Failed to get saved posts count: ${error.message}`);
      }

      return count || 0;
    } catch (error) {
      console.error('Error getting saved posts count:', error);
      throw error;
    }
  }

  /**
   * Remove a post from saved collection
   */
  static async removeSavedPost(userId: string, postId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('saved_posts')
        .delete()
        .eq('user_id', userId)
        .eq('post_id', postId);

      if (error) {
        throw new Error(`Failed to remove saved post: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error removing saved post:', error);
      throw error;
    }
  }

  /**
   * Check if a post is saved by user
   */
  static async isPostSaved(userId: string, postId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('saved_posts')
        .select('id')
        .eq('user_id', userId)
        .eq('post_id', postId)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
        throw new Error(`Failed to check if post is saved: ${error.message}`);
      }

      return !!data;
    } catch (error) {
      console.error('Error checking if post is saved:', error);
      return false;
    }
  }

  /**
   * Get saved posts by category (based on post content or author type)
   */
  static async getSavedPostsByCategory(
    userId: string,
    category: 'all' | 'vendors' | 'foodies',
    options: SavedPostsQueryOptions = {}
  ): Promise<{ savedPosts: SavedPostWithPost[]; hasMore: boolean; total: number }> {
    const { limit = 20, offset = 0 } = options;

    try {
      let query = supabase
        .from('saved_posts')
        .select(`
          *,
          post:posts!saved_posts_post_id_fkey (
            *,
            author:users!posts_author_id_fkey (
              id,
              username,
              display_name,
              avatar_url,
              user_type,
              created_at,
              updated_at
            ),
            like_count:likes(count),
            comment_count:comments(count),
            is_liked:likes!left(user_id),
            is_saved:saved_posts!left(user_id)
          )
        `, { count: 'exact' })
        .eq('user_id', userId)
        .not('post', 'is', null); // Only include posts that still exist

      // Apply category filter
      if (category === 'vendors') {
        query = query.eq('post.author.user_type', 'vendor');
      } else if (category === 'foodies') {
        query = query.eq('post.author.user_type', 'regular');
      }

      query = query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        throw new Error(`Failed to get saved posts by category: ${error.message}`);
      }

      const savedPosts: SavedPostWithPost[] = (data || []).map(savedPost => ({
        id: savedPost.id,
        user_id: savedPost.user_id,
        post_id: savedPost.post_id,
        created_at: savedPost.created_at,
        post: PostService.transformPostData(savedPost.post, userId),
      }));

      const hasMore = (count || 0) > offset + limit;

      return {
        savedPosts,
        hasMore,
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting saved posts by category:', error);
      throw error;
    }
  }

  /**
   * Search within saved posts
   */
  static async searchSavedPosts(
    userId: string,
    searchQuery: string,
    options: SavedPostsQueryOptions = {}
  ): Promise<{ savedPosts: SavedPostWithPost[]; hasMore: boolean; total: number }> {
    const { limit = 20, offset = 0 } = options;

    try {
      const { data, error, count } = await supabase
        .from('saved_posts')
        .select(`
          *,
          post:posts!saved_posts_post_id_fkey (
            *,
            author:users!posts_author_id_fkey (
              id,
              username,
              display_name,
              avatar_url,
              user_type,
              created_at,
              updated_at
            ),
            like_count:likes(count),
            comment_count:comments(count),
            is_liked:likes!left(user_id),
            is_saved:saved_posts!left(user_id)
          )
        `, { count: 'exact' })
        .eq('user_id', userId)
        .not('post', 'is', null)
        .or(`post.caption.ilike.%${searchQuery}%,post.location_address.ilike.%${searchQuery}%,post.venue_name.ilike.%${searchQuery}%,post.author.display_name.ilike.%${searchQuery}%,post.author.username.ilike.%${searchQuery}%`)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(`Failed to search saved posts: ${error.message}`);
      }

      const savedPosts: SavedPostWithPost[] = (data || []).map(savedPost => ({
        id: savedPost.id,
        user_id: savedPost.user_id,
        post_id: savedPost.post_id,
        created_at: savedPost.created_at,
        post: PostService.transformPostData(savedPost.post, userId),
      }));

      const hasMore = (count || 0) > offset + limit;

      return {
        savedPosts,
        hasMore,
        total: count || 0,
      };
    } catch (error) {
      console.error('Error searching saved posts:', error);
      throw error;
    }
  }

  /**
   * Bulk remove saved posts
   */
  static async bulkRemoveSavedPosts(
    userId: string,
    postIds: string[]
  ): Promise<{ success: boolean; removedCount: number }> {
    try {
      const { data, error } = await supabase
        .from('saved_posts')
        .delete()
        .eq('user_id', userId)
        .in('post_id', postIds)
        .select('id');

      if (error) {
        throw new Error(`Failed to bulk remove saved posts: ${error.message}`);
      }

      return {
        success: true,
        removedCount: data?.length || 0,
      };
    } catch (error) {
      console.error('Error bulk removing saved posts:', error);
      return {
        success: false,
        removedCount: 0,
      };
    }
  }

  /**
   * Get saved posts statistics
   */
  static async getSavedPostsStats(userId: string): Promise<{
    totalSaved: number;
    vendorPosts: number;
    regularPosts: number;
    deletedPosts: number;
  }> {
    try {
      const [totalResult, vendorResult, regularResult, deletedResult] = await Promise.all([
        // Total saved posts
        supabase
          .from('saved_posts')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId),
        
        // Vendor posts
        supabase
          .from('saved_posts')
          .select('*, post:posts!saved_posts_post_id_fkey(author:users!posts_author_id_fkey(user_type))', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('post.author.user_type', 'vendor'),
        
        // Regular user posts
        supabase
          .from('saved_posts')
          .select('*, post:posts!saved_posts_post_id_fkey(author:users!posts_author_id_fkey(user_type))', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('post.author.user_type', 'regular'),
        
        // Deleted posts (saved posts where the original post no longer exists)
        supabase
          .from('saved_posts')
          .select('*, post:posts!saved_posts_post_id_fkey(*)', { count: 'exact', head: true })
          .eq('user_id', userId)
          .is('post', null),
      ]);

      return {
        totalSaved: totalResult.count || 0,
        vendorPosts: vendorResult.count || 0,
        regularPosts: regularResult.count || 0,
        deletedPosts: deletedResult.count || 0,
      };
    } catch (error) {
      console.error('Error getting saved posts stats:', error);
      return {
        totalSaved: 0,
        vendorPosts: 0,
        regularPosts: 0,
        deletedPosts: 0,
      };
    }
  }
}

export default SavedPostsService;