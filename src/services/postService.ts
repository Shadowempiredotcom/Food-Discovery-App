import { supabase } from './supabase';
import { FoodPost, CreatePostData, LocationTag, UserProfile } from '../types';
import NotificationTriggerService from './notificationTriggerService';

export interface PostFilters {
  authorId?: string;
  location?: {
    latitude: number;
    longitude: number;
    radiusKm?: number;
  };
  userType?: 'regular' | 'vendor';
  hasLocation?: boolean;
  dateRange?: {
    from: string;
    to: string;
  };
}

export interface PostQueryOptions {
  limit?: number;
  offset?: number;
  orderBy?: 'created_at' | 'like_count' | 'comment_count';
  orderDirection?: 'asc' | 'desc';
}

export interface CreatePostRequest extends CreatePostData {
  cloudinary_public_id?: string;
  cloudinary_url?: string;
}

export interface UpdatePostRequest {
  caption?: string;
  location_tag?: LocationTag;
}

export class PostService {
  /**
   * Create a new food post
   */
  static async createPost(
    userId: string,
    postData: CreatePostRequest
  ): Promise<FoodPost> {
    try {
      const { data, error } = await supabase
        .from('posts')
        .insert({
          author_id: userId,
          image_url: postData.image_url,
          caption: postData.caption,
          latitude: postData.location_tag?.latitude,
          longitude: postData.location_tag?.longitude,
          location_address: postData.location_tag?.address,
          venue_name: postData.location_tag?.venue_name,
          cloudinary_public_id: postData.cloudinary_public_id,
          cloudinary_url: postData.cloudinary_url,
        })
        .select(`
          *,
          author:users!posts_author_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type,
            created_at,
            updated_at
          )
        `)
        .single();

      if (error) {
        throw new Error(`Failed to create post: ${error.message}`);
      }

      const post = this.transformPostData(data);

      // Send notifications to followers about the new post
      try {
        const { data: followersData } = await supabase
          .from('follows')
          .select('follower_id')
          .eq('following_id', userId);

        if (followersData && followersData.length > 0) {
          const followerIds = followersData.map(follow => follow.follower_id);
          const authorName = data.author.display_name || data.author.username;
          
          await NotificationTriggerService.sendNewPostNotification(
            followerIds,
            userId,
            authorName,
            post.id
          );
        }
      } catch (notificationError) {
        console.warn('Failed to send new post notifications:', notificationError);
        // Don't fail the post creation if notification fails
      }

      return post;
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
  }

  /**
   * Get a single post by ID
   */
  static async getPostById(postId: string, userId?: string): Promise<FoodPost | null> {
    try {
      let query = supabase
        .from('posts')
        .select(`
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
          comment_count:comments(count)
        `)
        .eq('id', postId);

      // Add user-specific data if userId is provided
      if (userId) {
        query = query.select(`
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
          is_liked:likes!inner(user_id),
          is_saved:saved_posts!inner(user_id)
        `);
      }

      const { data, error } = await query.single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Post not found
        }
        throw new Error(`Failed to get post: ${error.message}`);
      }

      return this.transformPostData(data, userId);
    } catch (error) {
      console.error('Error getting post:', error);
      throw error;
    }
  }

  /**
   * Get posts with filters and pagination
   */
  static async getPosts(
    filters: PostFilters = {},
    options: PostQueryOptions = {},
    userId?: string
  ): Promise<{ posts: FoodPost[]; hasMore: boolean; total: number }> {
    try {
      const {
        limit = 20,
        offset = 0,
        orderBy = 'created_at',
        orderDirection = 'desc',
      } = options;

      let query = supabase
        .from('posts')
        .select(`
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
          comment_count:comments(count)
        `, { count: 'exact' });

      // Add user-specific data if userId is provided
      if (userId) {
        query = query.select(`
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
        `, { count: 'exact' });
      }

      // Apply filters
      if (filters.authorId) {
        query = query.eq('author_id', filters.authorId);
      }

      if (filters.userType) {
        query = query.eq('author.user_type', filters.userType);
      }

      if (filters.hasLocation !== undefined) {
        if (filters.hasLocation) {
          query = query.not('latitude', 'is', null).not('longitude', 'is', null);
        } else {
          query = query.or('latitude.is.null,longitude.is.null');
        }
      }

      if (filters.location) {
        const { latitude, longitude, radiusKm = 5 } = filters.location;
        // Use PostGIS earth distance function for location filtering
        query = query.rpc('posts_within_radius', {
          lat: latitude,
          lng: longitude,
          radius_km: radiusKm,
        });
      }

      if (filters.dateRange) {
        query = query
          .gte('created_at', filters.dateRange.from)
          .lte('created_at', filters.dateRange.to);
      }

      // Apply ordering and pagination
      query = query
        .order(orderBy, { ascending: orderDirection === 'asc' })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        throw new Error(`Failed to get posts: ${error.message}`);
      }

      const posts = (data || []).map(post => this.transformPostData(post, userId));
      const hasMore = (count || 0) > offset + limit;

      return {
        posts,
        hasMore,
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting posts:', error);
      throw error;
    }
  }

  /**
   * Update a post
   */
  static async updatePost(
    postId: string,
    userId: string,
    updateData: UpdatePostRequest
  ): Promise<FoodPost> {
    try {
      const { data, error } = await supabase
        .from('posts')
        .update({
          caption: updateData.caption,
          latitude: updateData.location_tag?.latitude,
          longitude: updateData.location_tag?.longitude,
          location_address: updateData.location_tag?.address,
          venue_name: updateData.location_tag?.venue_name,
          updated_at: new Date().toISOString(),
        })
        .eq('id', postId)
        .eq('author_id', userId) // Ensure user can only update their own posts
        .select(`
          *,
          author:users!posts_author_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type,
            created_at,
            updated_at
          )
        `)
        .single();

      if (error) {
        throw new Error(`Failed to update post: ${error.message}`);
      }

      return this.transformPostData(data);
    } catch (error) {
      console.error('Error updating post:', error);
      throw error;
    }
  }

  /**
   * Delete a post
   */
  static async deletePost(postId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId)
        .eq('author_id', userId); // Ensure user can only delete their own posts

      if (error) {
        throw new Error(`Failed to delete post: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error deleting post:', error);
      throw error;
    }
  }

  /**
   * Get posts by location (nearby posts)
   */
  static async getNearbyPosts(
    latitude: number,
    longitude: number,
    radiusKm: number = 5,
    options: PostQueryOptions = {},
    userId?: string
  ): Promise<{ posts: FoodPost[]; hasMore: boolean }> {
    return this.getPosts(
      {
        location: { latitude, longitude, radiusKm },
        hasLocation: true,
      },
      options,
      userId
    );
  }

  /**
   * Get posts for discovery feed (trending, followed users, etc.)
   */
  static async getDiscoveryPosts(
    userId?: string,
    options: PostQueryOptions = {}
  ): Promise<{ posts: FoodPost[]; hasMore: boolean }> {
    // For now, return all posts ordered by engagement
    // In a real implementation, this would include more sophisticated algorithms
    return this.getPosts(
      {},
      {
        ...options,
        orderBy: 'like_count',
        orderDirection: 'desc',
      },
      userId
    );
  }

  /**
   * Get user's own posts
   */
  static async getUserPosts(
    authorId: string,
    options: PostQueryOptions = {},
    viewerId?: string
  ): Promise<{ posts: FoodPost[]; hasMore: boolean }> {
    return this.getPosts(
      { authorId },
      options,
      viewerId
    );
  }

  /**
   * Search posts by caption or location
   */
  static async searchPosts(
    query: string,
    options: PostQueryOptions = {},
    userId?: string
  ): Promise<{ posts: FoodPost[]; hasMore: boolean }> {
    try {
      const {
        limit = 20,
        offset = 0,
        orderBy = 'created_at',
        orderDirection = 'desc',
      } = options;

      let supabaseQuery = supabase
        .from('posts')
        .select(`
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
          comment_count:comments(count)
        `, { count: 'exact' });

      // Add user-specific data if userId is provided
      if (userId) {
        supabaseQuery = supabaseQuery.select(`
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
        `, { count: 'exact' });
      }

      // Search in caption, location_address, and venue_name
      supabaseQuery = supabaseQuery
        .or(`caption.ilike.%${query}%,location_address.ilike.%${query}%,venue_name.ilike.%${query}%`)
        .order(orderBy, { ascending: orderDirection === 'asc' })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await supabaseQuery;

      if (error) {
        throw new Error(`Failed to search posts: ${error.message}`);
      }

      const posts = (data || []).map(post => this.transformPostData(post, userId));
      const hasMore = (count || 0) > offset + limit;

      return { posts, hasMore };
    } catch (error) {
      console.error('Error searching posts:', error);
      throw error;
    }
  }

  /**
   * Transform raw database data to FoodPost interface
   */
  static transformPostData(data: any, userId?: string): FoodPost {
    const locationTag: LocationTag | undefined = 
      data.latitude && data.longitude
        ? {
            latitude: data.latitude,
            longitude: data.longitude,
            address: data.location_address,
            venue_name: data.venue_name,
          }
        : undefined;

    return {
      id: data.id,
      author_id: data.author_id,
      author: {
        id: data.author.id,
        email: data.author.email || '',
        username: data.author.username,
        display_name: data.author.display_name,
        avatar_url: data.author.avatar_url,
        user_type: data.author.user_type,
        created_at: data.author.created_at,
        updated_at: data.author.updated_at,
        follower_count: 0, // Will be populated separately if needed
        following_count: 0, // Will be populated separately if needed
        posts_count: 0, // Will be populated separately if needed
      },
      image_url: data.image_url,
      caption: data.caption,
      location_tag: locationTag,
      created_at: data.created_at,
      updated_at: data.updated_at,
      like_count: Array.isArray(data.like_count) ? data.like_count.length : (data.like_count || 0),
      comment_count: Array.isArray(data.comment_count) ? data.comment_count.length : (data.comment_count || 0),
      is_liked: userId ? (Array.isArray(data.is_liked) ? data.is_liked.some((like: any) => like.user_id === userId) : false) : false,
      is_saved: userId ? (Array.isArray(data.is_saved) ? data.is_saved.some((save: any) => save.user_id === userId) : false) : false,
      cloudinary_public_id: data.cloudinary_public_id,
      cloudinary_url: data.cloudinary_url,
    };
  }
}

export default PostService;