import { supabase } from './supabase';
import { FoodPost, LocationTag } from '../types';
import { PostService } from './postService';
import { FeedCacheService } from './feedCacheService';

export interface FeedScore {
  engagement_score: number;  // (likes + comments * 2) / hours_since_post
  recency_score: number;     // Exponential decay over 48 hours
  follow_boost: number;      // 2x multiplier for followed accounts
  diversity_score: number;   // Geographic and content diversity
  final_score: number;       // Weighted combination
}

export interface FeedRequest {
  user_id?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  radius_km?: number;
  limit?: number;
  offset?: number;
  filter?: 'all' | 'vendors' | 'foodies' | 'trending';
}

export interface FeedResponse {
  posts: FoodPost[];
  has_more: boolean;
  next_offset: number;
  algorithm_info?: {
    total_candidates: number;
    location_filtered: number;
    engagement_boosted: number;
    content_mixed: boolean;
    geographic_diversity_score?: number;
    follow_boosted_posts?: number;
    vendor_content_ratio?: number;
  };
}

export class FeedService {
  private static readonly DEFAULT_RADIUS_KM = 5;
  private static readonly MAX_RADIUS_KM = 50;
  private static readonly VENDOR_CONTENT_RATIO = 0.4; // 40% vendor content
  private static readonly RECENCY_WINDOW_HOURS = 24;
  private static readonly TRENDING_WINDOW_HOURS = 24;
  private static readonly ENGAGEMENT_BOOST_THRESHOLD = 5; // Minimum likes for boost

  /**
   * Generate nearby feed based on user location
   */
  static async generateNearbyFeed(request: FeedRequest, useCache: boolean = true): Promise<FeedResponse> {
    const {
      user_id,
      location,
      radius_km = this.DEFAULT_RADIUS_KM,
      limit = 20,
      offset = 0,
      filter = 'all',
    } = request;

    if (!location) {
      throw new Error('Location is required for nearby feed');
    }

    // Try to get from cache first (only for first page)
    if (useCache && offset === 0) {
      try {
        const cachedFeed = await FeedCacheService.getCachedNearbyFeed(location, filter);
        if (cachedFeed) {
          return {
            posts: cachedFeed.posts.slice(0, limit),
            has_more: cachedFeed.hasMore,
            next_offset: limit,
            algorithm_info: cachedFeed.algorithmInfo,
          };
        }
      } catch (cacheError) {
        console.warn('Cache error, proceeding with fresh data:', cacheError);
      }
    }

    try {
      // Step 1: Get posts within radius using PostGIS
      const locationFilteredPosts = await this.getPostsWithinRadius(
        location.latitude,
        location.longitude,
        Math.min(radius_km, this.MAX_RADIUS_KM),
        user_id
      );

      // Step 2: Apply content filtering
      const filteredPosts = this.applyContentFilter(locationFilteredPosts, filter);

      // Step 3: Apply nearby feed algorithm
      const scoredPosts = await this.applyNearbyFeedAlgorithm(
        filteredPosts,
        location,
        user_id
      );

      // Step 4: Apply content mixing (vendor/user balance)
      const mixedPosts = this.applyContentMixing(scoredPosts);

      // Step 5: Apply pagination
      const paginatedPosts = mixedPosts.slice(offset, offset + limit);
      const hasMore = mixedPosts.length > offset + limit;

      const response: FeedResponse = {
        posts: paginatedPosts,
        has_more: hasMore,
        next_offset: offset + limit,
        algorithm_info: {
          total_candidates: locationFilteredPosts.length,
          location_filtered: filteredPosts.length,
          engagement_boosted: scoredPosts.filter(p => p.engagement_boost > 1).length,
          content_mixed: true,
        },
      };

      // Cache the result (only for first page)
      if (useCache && offset === 0) {
        try {
          await FeedCacheService.cacheNearbyFeed(
            mixedPosts,
            location,
            filter,
            hasMore,
            response.algorithm_info
          );
        } catch (cacheError) {
          console.warn('Failed to cache nearby feed:', cacheError);
        }
      }

      return response;
    } catch (error) {
      console.error('Error generating nearby feed:', error);
      throw error;
    }
  }

  /**
   * Generate discovery feed based on engagement and follows
   */
  static async generateDiscoveryFeed(request: FeedRequest, useCache: boolean = true): Promise<FeedResponse> {
    const {
      user_id,
      location,
      limit = 20,
      offset = 0,
      filter = 'all',
    } = request;

    // Try to get from cache first (only for first page)
    if (useCache && offset === 0) {
      try {
        const cachedFeed = await FeedCacheService.getCachedDiscoveryFeed(filter);
        if (cachedFeed) {
          return {
            posts: cachedFeed.posts.slice(0, limit),
            has_more: cachedFeed.hasMore,
            next_offset: limit,
            algorithm_info: cachedFeed.algorithmInfo,
          };
        }
      } catch (cacheError) {
        console.warn('Cache error, proceeding with fresh data:', cacheError);
      }
    }

    try {
      // Step 1: Get all posts (or recent posts for performance)
      const allPosts = await this.getRecentPosts(user_id, 1000); // Get last 1000 posts

      // Step 2: Apply content filtering
      const filteredPosts = this.applyContentFilter(allPosts, filter);

      // Step 3: Calculate discovery feed scores
      const scoredPosts = await this.applyDiscoveryFeedAlgorithm(
        filteredPosts,
        user_id,
        location
      );

      // Step 4: Sort by final score
      const sortedPosts = scoredPosts.sort((a, b) => b.final_score - a.final_score);

      // Step 5: Apply pagination
      const paginatedPosts = sortedPosts.slice(offset, offset + limit);
      const hasMore = sortedPosts.length > offset + limit;

      // Calculate additional algorithm insights
      const followBoostedPosts = scoredPosts.filter(p => p.follow_boost > 1).length;
      const vendorPosts = sortedPosts.filter(p => p.author.user_type === 'vendor').length;
      const vendorRatio = sortedPosts.length > 0 ? vendorPosts / sortedPosts.length : 0;
      
      // Calculate geographic diversity score
      const uniqueLocations = new Set(
        sortedPosts
          .filter(p => p.location_tag)
          .map(p => `${Math.floor(p.location_tag!.latitude * 10)},${Math.floor(p.location_tag!.longitude * 10)}`)
      );
      const geographicDiversityScore = Math.min(1, uniqueLocations.size / 10); // Normalize to 0-1

      const response: FeedResponse = {
        posts: paginatedPosts,
        has_more: hasMore,
        next_offset: offset + limit,
        algorithm_info: {
          total_candidates: allPosts.length,
          location_filtered: filteredPosts.length,
          engagement_boosted: scoredPosts.filter(p => p.engagement_score > 1).length,
          content_mixed: false,
          geographic_diversity_score: geographicDiversityScore,
          follow_boosted_posts: followBoostedPosts,
          vendor_content_ratio: vendorRatio,
        },
      };

      // Cache the result (only for first page)
      if (useCache && offset === 0) {
        try {
          await FeedCacheService.cacheDiscoveryFeed(
            sortedPosts,
            filter,
            hasMore,
            response.algorithm_info
          );
        } catch (cacheError) {
          console.warn('Failed to cache discovery feed:', cacheError);
        }
      }

      return response;
    } catch (error) {
      console.error('Error generating discovery feed:', error);
      throw error;
    }
  }

  /**
   * Get trending posts for a specific time window
   */
  static async getTrendingPosts(
    location?: { latitude: number; longitude: number },
    radius_km: number = this.DEFAULT_RADIUS_KM,
    limit: number = 20,
    user_id?: string,
    useCache: boolean = true
  ): Promise<FoodPost[]> {
    // Try to get from cache first
    if (useCache) {
      try {
        const cachedTrending = await FeedCacheService.getCachedTrendingPosts();
        if (cachedTrending) {
          return cachedTrending.slice(0, limit);
        }
      } catch (cacheError) {
        console.warn('Cache error, proceeding with fresh data:', cacheError);
      }
    }

    try {
      const hoursAgo = new Date();
      hoursAgo.setHours(hoursAgo.getHours() - this.TRENDING_WINDOW_HOURS);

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
        .gte('created_at', hoursAgo.toISOString())
        .order('created_at', { ascending: false });

      // Add user-specific data if userId is provided
      if (user_id) {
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
        `);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get trending posts: ${error.message}`);
      }

      let posts = (data || []).map(post => PostService.transformPostData(post, user_id));

      // Apply location filter if provided
      if (location) {
        posts = posts.filter(post => {
          if (!post.location_tag) return false;
          const distance = this.calculateDistance(
            location.latitude,
            location.longitude,
            post.location_tag.latitude,
            post.location_tag.longitude
          );
          return distance <= radius_km;
        });
      }

      // Calculate trending scores and sort
      const trendingPosts = posts
        .map(post => ({
          ...post,
          trending_score: this.calculateTrendingScore(post),
        }))
        .sort((a, b) => b.trending_score - a.trending_score)
        .slice(0, limit);

      // Cache the trending posts
      if (useCache) {
        try {
          await FeedCacheService.cacheTrendingPosts(trendingPosts);
        } catch (cacheError) {
          console.warn('Failed to cache trending posts:', cacheError);
        }
      }

      return trendingPosts;
    } catch (error) {
      console.error('Error getting trending posts:', error);
      throw error;
    }
  }

  /**
   * Get posts within radius using PostGIS
   */
  private static async getPostsWithinRadius(
    latitude: number,
    longitude: number,
    radiusKm: number,
    userId?: string
  ): Promise<FoodPost[]> {
    try {
      const { data, error } = await supabase.rpc('posts_within_radius', {
        lat: latitude,
        lng: longitude,
        radius_km: radiusKm,
      });

      if (error) {
        throw new Error(`Failed to get posts within radius: ${error.message}`);
      }

      // Transform and enrich posts with engagement data
      const enrichedPosts = await Promise.all(
        (data || []).map(async (post: any) => {
          const enrichedPost = await this.enrichPostWithEngagement(post, userId);
          return PostService.transformPostData(enrichedPost, userId);
        })
      );

      return enrichedPosts;
    } catch (error) {
      console.error('Error getting posts within radius:', error);
      throw error;
    }
  }

  /**
   * Get recent posts for discovery feed
   */
  private static async getRecentPosts(userId?: string, limit: number = 1000): Promise<FoodPost[]> {
    try {
      const hoursAgo = new Date();
      hoursAgo.setHours(hoursAgo.getHours() - 48); // Last 48 hours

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
        .gte('created_at', hoursAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(limit);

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
        `);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get recent posts: ${error.message}`);
      }

      return (data || []).map(post => PostService.transformPostData(post, userId));
    } catch (error) {
      console.error('Error getting recent posts:', error);
      throw error;
    }
  }

  /**
   * Apply content filter based on user preference
   */
  private static applyContentFilter(posts: FoodPost[], filter: string): FoodPost[] {
    switch (filter) {
      case 'vendors':
        return posts.filter(post => post.author.user_type === 'vendor');
      case 'foodies':
        return posts.filter(post => post.author.user_type === 'regular');
      case 'trending':
        // For trending, we'll apply trending score later
        return posts.filter(post => post.like_count > 0 || post.comment_count > 0);
      default:
        return posts;
    }
  }

  /**
   * Apply nearby feed algorithm
   */
  private static async applyNearbyFeedAlgorithm(
    posts: FoodPost[],
    userLocation: { latitude: number; longitude: number },
    userId?: string
  ): Promise<(FoodPost & { engagement_boost: number; recency_score: number })[]> {
    const now = new Date();

    return posts.map(post => {
      // Calculate recency score (higher for recent posts)
      const hoursAgo = (now.getTime() - new Date(post.created_at).getTime()) / (1000 * 60 * 60);
      const recencyScore = Math.max(0, 1 - (hoursAgo / this.RECENCY_WINDOW_HOURS));

      // Calculate engagement boost
      const totalEngagement = post.like_count + (post.comment_count * 2);
      const engagementBoost = totalEngagement >= this.ENGAGEMENT_BOOST_THRESHOLD ? 1.5 : 1;

      // Calculate distance score (closer is better)
      let distanceScore = 1;
      if (post.location_tag) {
        const distance = this.calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          post.location_tag.latitude,
          post.location_tag.longitude
        );
        distanceScore = Math.max(0.1, 1 - (distance / this.DEFAULT_RADIUS_KM));
      }

      return {
        ...post,
        engagement_boost: engagementBoost,
        recency_score: recencyScore * distanceScore * engagementBoost,
      };
    });
  }

  /**
   * Apply discovery feed algorithm with comprehensive scoring
   */
  private static async applyDiscoveryFeedAlgorithm(
    posts: FoodPost[],
    userId?: string,
    userLocation?: { latitude: number; longitude: number }
  ): Promise<(FoodPost & FeedScore)[]> {
    const now = new Date();
    
    // Get user's following list for follow boost
    const followingIds = userId ? await this.getUserFollowingIds(userId) : [];

    return posts.map(post => {
      // Calculate engagement score
      const hoursAgo = Math.max(1, (now.getTime() - new Date(post.created_at).getTime()) / (1000 * 60 * 60));
      const engagementScore = (post.like_count + (post.comment_count * 2)) / hoursAgo;

      // Calculate recency score (exponential decay over 48 hours)
      const recencyScore = Math.exp(-hoursAgo / 24); // Decay over 24 hours

      // Calculate follow boost
      const followBoost = followingIds.includes(post.author_id) ? 2 : 1;

      // Calculate diversity score (geographic and content diversity)
      let diversityScore = 1;
      if (userLocation && post.location_tag) {
        const distance = this.calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          post.location_tag.latitude,
          post.location_tag.longitude
        );
        // Enhanced geographic diversity scoring
        if (distance > 50) {
          diversityScore = 1.3; // International content
        } else if (distance > 20) {
          diversityScore = 1.2; // Regional content
        } else if (distance > 5) {
          diversityScore = 1.1; // Nearby but diverse
        } else {
          diversityScore = 1.0; // Local content
        }
      }
      
      // Content type diversity boost
      if (post.author.user_type === 'vendor') {
        diversityScore *= 1.05; // Slight boost for professional content
      }

      // Calculate final score (weighted combination)
      const finalScore = (
        engagementScore * 0.4 +
        recencyScore * 0.3 +
        (followBoost - 1) * 0.2 + // Normalize follow boost
        (diversityScore - 1) * 0.1 // Normalize diversity score
      );

      return {
        ...post,
        engagement_score: engagementScore,
        recency_score: recencyScore,
        follow_boost: followBoost,
        diversity_score: diversityScore,
        final_score: finalScore,
      };
    });
  }

  /**
   * Apply content mixing to balance vendor and user content
   */
  private static applyContentMixing(posts: (FoodPost & any)[]): FoodPost[] {
    const vendorPosts = posts.filter(post => post.author.user_type === 'vendor');
    const userPosts = posts.filter(post => post.author.user_type === 'regular');

    // Sort both arrays by their scores
    vendorPosts.sort((a, b) => (b.recency_score || b.final_score) - (a.recency_score || a.final_score));
    userPosts.sort((a, b) => (b.recency_score || b.final_score) - (a.recency_score || a.final_score));

    // Mix content with 60% user, 40% vendor ratio
    const mixedPosts: FoodPost[] = [];
    let vendorIndex = 0;
    let userIndex = 0;

    while (vendorIndex < vendorPosts.length || userIndex < userPosts.length) {
      // Add user posts (60% of content)
      for (let i = 0; i < 3 && userIndex < userPosts.length; i++) {
        mixedPosts.push(userPosts[userIndex++]);
      }

      // Add vendor posts (40% of content)
      for (let i = 0; i < 2 && vendorIndex < vendorPosts.length; i++) {
        mixedPosts.push(vendorPosts[vendorIndex++]);
      }
    }

    return mixedPosts;
  }

  /**
   * Calculate trending score for a post
   */
  private static calculateTrendingScore(post: FoodPost): number {
    const now = new Date();
    const hoursAgo = (now.getTime() - new Date(post.created_at).getTime()) / (1000 * 60 * 60);
    
    // Trending score: engagement divided by time, with recency boost
    const engagementScore = post.like_count + (post.comment_count * 2);
    const timeDecay = Math.max(0.1, 1 / (1 + hoursAgo / 6)); // Decay over 6 hours
    
    return engagementScore * timeDecay;
  }

  /**
   * Get user's following IDs for follow boost calculation
   */
  private static async getUserFollowingIds(userId: string): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', userId);

      if (error) {
        console.error('Error getting user following:', error);
        return [];
      }

      return (data || []).map(follow => follow.following_id);
    } catch (error) {
      console.error('Error getting user following:', error);
      return [];
    }
  }

  /**
   * Enrich post with engagement data
   */
  private static async enrichPostWithEngagement(post: any, userId?: string): Promise<any> {
    try {
      // Get engagement counts
      const [likesResult, commentsResult] = await Promise.all([
        supabase.from('likes').select('id', { count: 'exact' }).eq('post_id', post.id),
        supabase.from('comments').select('id', { count: 'exact' }).eq('post_id', post.id),
      ]);

      const likeCount = likesResult.count || 0;
      const commentCount = commentsResult.count || 0;

      // Get user interaction status if userId provided
      let isLiked = false;
      let isSaved = false;

      if (userId) {
        const [likedResult, savedResult] = await Promise.all([
          supabase.from('likes').select('id').eq('post_id', post.id).eq('user_id', userId).single(),
          supabase.from('saved_posts').select('id').eq('post_id', post.id).eq('user_id', userId).single(),
        ]);

        isLiked = !likedResult.error;
        isSaved = !savedResult.error;
      }

      return {
        ...post,
        like_count: likeCount,
        comment_count: commentCount,
        is_liked: isLiked,
        is_saved: isSaved,
      };
    } catch (error) {
      console.error('Error enriching post with engagement:', error);
      return {
        ...post,
        like_count: 0,
        comment_count: 0,
        is_liked: false,
        is_saved: false,
      };
    }
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  private static calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}

export default FeedService;