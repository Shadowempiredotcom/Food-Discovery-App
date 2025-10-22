import AsyncStorage from '@react-native-async-storage/async-storage';
import { FoodPost } from '../types';
import { FeedResponse } from './feedService';

export interface CachedFeed {
  posts: FoodPost[];
  timestamp: number;
  location?: {
    latitude: number;
    longitude: number;
  };
  filter?: string;
  hasMore: boolean;
  algorithmInfo?: FeedResponse['algorithm_info'];
}

export interface CacheConfig {
  maxAge: number; // Maximum age in milliseconds
  maxSize: number; // Maximum number of posts to cache
  locationThreshold: number; // Distance threshold for location-based cache invalidation (km)
}

export class FeedCacheService {
  private static readonly DEFAULT_CONFIG: CacheConfig = {
    maxAge: 5 * 60 * 1000, // 5 minutes
    maxSize: 100, // 100 posts max
    locationThreshold: 1, // 1km threshold
  };

  private static readonly CACHE_KEYS = {
    NEARBY_FEED: 'feed_cache_nearby',
    DISCOVERY_FEED: 'feed_cache_discovery',
    TRENDING_POSTS: 'feed_cache_trending',
    USER_LOCATION: 'feed_cache_user_location',
  };

  /**
   * Cache nearby feed data
   */
  static async cacheNearbyFeed(
    posts: FoodPost[],
    location: { latitude: number; longitude: number },
    filter: string = 'all',
    hasMore: boolean = false,
    algorithmInfo?: FeedResponse['algorithm_info'],
    config: Partial<CacheConfig> = {}
  ): Promise<void> {
    try {
      const cacheConfig = { ...this.DEFAULT_CONFIG, ...config };
      
      const cachedFeed: CachedFeed = {
        posts: posts.slice(0, cacheConfig.maxSize),
        timestamp: Date.now(),
        location,
        filter,
        hasMore,
        algorithmInfo,
      };

      await AsyncStorage.setItem(
        `${this.CACHE_KEYS.NEARBY_FEED}_${filter}`,
        JSON.stringify(cachedFeed)
      );

      // Cache user location for cache invalidation
      await AsyncStorage.setItem(
        this.CACHE_KEYS.USER_LOCATION,
        JSON.stringify(location)
      );
    } catch (error) {
      console.error('Error caching nearby feed:', error);
    }
  }

  /**
   * Get cached nearby feed data
   */
  static async getCachedNearbyFeed(
    currentLocation: { latitude: number; longitude: number },
    filter: string = 'all',
    config: Partial<CacheConfig> = {}
  ): Promise<CachedFeed | null> {
    try {
      const cacheConfig = { ...this.DEFAULT_CONFIG, ...config };
      
      const cachedData = await AsyncStorage.getItem(
        `${this.CACHE_KEYS.NEARBY_FEED}_${filter}`
      );

      if (!cachedData) {
        return null;
      }

      const cachedFeed: CachedFeed = JSON.parse(cachedData);

      // Check if cache is expired
      if (Date.now() - cachedFeed.timestamp > cacheConfig.maxAge) {
        await this.invalidateNearbyFeedCache(filter);
        return null;
      }

      // Check if location has changed significantly
      if (cachedFeed.location) {
        const distance = this.calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          cachedFeed.location.latitude,
          cachedFeed.location.longitude
        );

        if (distance > cacheConfig.locationThreshold) {
          await this.invalidateNearbyFeedCache(filter);
          return null;
        }
      }

      return cachedFeed;
    } catch (error) {
      console.error('Error getting cached nearby feed:', error);
      return null;
    }
  }

  /**
   * Cache discovery feed data
   */
  static async cacheDiscoveryFeed(
    posts: FoodPost[],
    filter: string = 'all',
    hasMore: boolean = false,
    algorithmInfo?: FeedResponse['algorithm_info'],
    config: Partial<CacheConfig> = {}
  ): Promise<void> {
    try {
      const cacheConfig = { ...this.DEFAULT_CONFIG, ...config };
      
      const cachedFeed: CachedFeed = {
        posts: posts.slice(0, cacheConfig.maxSize),
        timestamp: Date.now(),
        filter,
        hasMore,
        algorithmInfo,
      };

      await AsyncStorage.setItem(
        `${this.CACHE_KEYS.DISCOVERY_FEED}_${filter}`,
        JSON.stringify(cachedFeed)
      );
    } catch (error) {
      console.error('Error caching discovery feed:', error);
    }
  }

  /**
   * Get cached discovery feed data
   */
  static async getCachedDiscoveryFeed(
    filter: string = 'all',
    config: Partial<CacheConfig> = {}
  ): Promise<CachedFeed | null> {
    try {
      const cacheConfig = { ...this.DEFAULT_CONFIG, ...config };
      
      const cachedData = await AsyncStorage.getItem(
        `${this.CACHE_KEYS.DISCOVERY_FEED}_${filter}`
      );

      if (!cachedData) {
        return null;
      }

      const cachedFeed: CachedFeed = JSON.parse(cachedData);

      // Check if cache is expired
      if (Date.now() - cachedFeed.timestamp > cacheConfig.maxAge) {
        await this.invalidateDiscoveryFeedCache(filter);
        return null;
      }

      return cachedFeed;
    } catch (error) {
      console.error('Error getting cached discovery feed:', error);
      return null;
    }
  }

  /**
   * Cache trending posts
   */
  static async cacheTrendingPosts(
    posts: FoodPost[],
    config: Partial<CacheConfig> = {}
  ): Promise<void> {
    try {
      const cacheConfig = { ...this.DEFAULT_CONFIG, ...config };
      
      const cachedFeed: CachedFeed = {
        posts: posts.slice(0, Math.min(20, cacheConfig.maxSize)), // Limit trending to 20 posts
        timestamp: Date.now(),
        hasMore: false,
      };

      await AsyncStorage.setItem(
        this.CACHE_KEYS.TRENDING_POSTS,
        JSON.stringify(cachedFeed)
      );
    } catch (error) {
      console.error('Error caching trending posts:', error);
    }
  }

  /**
   * Get cached trending posts
   */
  static async getCachedTrendingPosts(
    config: Partial<CacheConfig> = {}
  ): Promise<FoodPost[] | null> {
    try {
      const cacheConfig = { ...this.DEFAULT_CONFIG, ...config };
      
      const cachedData = await AsyncStorage.getItem(this.CACHE_KEYS.TRENDING_POSTS);

      if (!cachedData) {
        return null;
      }

      const cachedFeed: CachedFeed = JSON.parse(cachedData);

      // Check if cache is expired (shorter expiry for trending)
      const trendingMaxAge = Math.min(cacheConfig.maxAge, 2 * 60 * 1000); // Max 2 minutes for trending
      if (Date.now() - cachedFeed.timestamp > trendingMaxAge) {
        await this.invalidateTrendingCache();
        return null;
      }

      return cachedFeed.posts;
    } catch (error) {
      console.error('Error getting cached trending posts:', error);
      return null;
    }
  }

  /**
   * Invalidate nearby feed cache
   */
  static async invalidateNearbyFeedCache(filter?: string): Promise<void> {
    try {
      if (filter) {
        await AsyncStorage.removeItem(`${this.CACHE_KEYS.NEARBY_FEED}_${filter}`);
      } else {
        // Invalidate all nearby feed caches
        const filters = ['all', 'vendors', 'foodies', 'trending'];
        await Promise.all(
          filters.map(f => AsyncStorage.removeItem(`${this.CACHE_KEYS.NEARBY_FEED}_${f}`))
        );
      }
    } catch (error) {
      console.error('Error invalidating nearby feed cache:', error);
    }
  }

  /**
   * Invalidate discovery feed cache
   */
  static async invalidateDiscoveryFeedCache(filter?: string): Promise<void> {
    try {
      if (filter) {
        await AsyncStorage.removeItem(`${this.CACHE_KEYS.DISCOVERY_FEED}_${filter}`);
      } else {
        // Invalidate all discovery feed caches
        const filters = ['all', 'vendors', 'foodies', 'trending'];
        await Promise.all(
          filters.map(f => AsyncStorage.removeItem(`${this.CACHE_KEYS.DISCOVERY_FEED}_${f}`))
        );
      }
    } catch (error) {
      console.error('Error invalidating discovery feed cache:', error);
    }
  }

  /**
   * Invalidate trending cache
   */
  static async invalidateTrendingCache(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.CACHE_KEYS.TRENDING_POSTS);
    } catch (error) {
      console.error('Error invalidating trending cache:', error);
    }
  }

  /**
   * Invalidate all feed caches
   */
  static async invalidateAllCaches(): Promise<void> {
    try {
      await Promise.all([
        this.invalidateNearbyFeedCache(),
        this.invalidateDiscoveryFeedCache(),
        this.invalidateTrendingCache(),
        AsyncStorage.removeItem(this.CACHE_KEYS.USER_LOCATION),
      ]);
    } catch (error) {
      console.error('Error invalidating all caches:', error);
    }
  }

  /**
   * Update cached post (when user interacts with a post)
   */
  static async updateCachedPost(
    postId: string,
    updates: Partial<FoodPost>
  ): Promise<void> {
    try {
      const filters = ['all', 'vendors', 'foodies', 'trending'];
      
      // Update in nearby feed caches
      for (const filter of filters) {
        const cacheKey = `${this.CACHE_KEYS.NEARBY_FEED}_${filter}`;
        const cachedData = await AsyncStorage.getItem(cacheKey);
        
        if (cachedData) {
          const cachedFeed: CachedFeed = JSON.parse(cachedData);
          const postIndex = cachedFeed.posts.findIndex(post => post.id === postId);
          
          if (postIndex !== -1) {
            cachedFeed.posts[postIndex] = { ...cachedFeed.posts[postIndex], ...updates };
            await AsyncStorage.setItem(cacheKey, JSON.stringify(cachedFeed));
          }
        }
      }

      // Update in discovery feed caches
      for (const filter of filters) {
        const cacheKey = `${this.CACHE_KEYS.DISCOVERY_FEED}_${filter}`;
        const cachedData = await AsyncStorage.getItem(cacheKey);
        
        if (cachedData) {
          const cachedFeed: CachedFeed = JSON.parse(cachedData);
          const postIndex = cachedFeed.posts.findIndex(post => post.id === postId);
          
          if (postIndex !== -1) {
            cachedFeed.posts[postIndex] = { ...cachedFeed.posts[postIndex], ...updates };
            await AsyncStorage.setItem(cacheKey, JSON.stringify(cachedFeed));
          }
        }
      }

      // Update in trending cache
      const trendingData = await AsyncStorage.getItem(this.CACHE_KEYS.TRENDING_POSTS);
      if (trendingData) {
        const cachedFeed: CachedFeed = JSON.parse(trendingData);
        const postIndex = cachedFeed.posts.findIndex(post => post.id === postId);
        
        if (postIndex !== -1) {
          cachedFeed.posts[postIndex] = { ...cachedFeed.posts[postIndex], ...updates };
          await AsyncStorage.setItem(this.CACHE_KEYS.TRENDING_POSTS, JSON.stringify(cachedFeed));
        }
      }
    } catch (error) {
      console.error('Error updating cached post:', error);
    }
  }

  /**
   * Remove post from all caches (when post is deleted)
   */
  static async removeCachedPost(postId: string): Promise<void> {
    try {
      const filters = ['all', 'vendors', 'foodies', 'trending'];
      
      // Remove from nearby feed caches
      for (const filter of filters) {
        const cacheKey = `${this.CACHE_KEYS.NEARBY_FEED}_${filter}`;
        const cachedData = await AsyncStorage.getItem(cacheKey);
        
        if (cachedData) {
          const cachedFeed: CachedFeed = JSON.parse(cachedData);
          cachedFeed.posts = cachedFeed.posts.filter(post => post.id !== postId);
          await AsyncStorage.setItem(cacheKey, JSON.stringify(cachedFeed));
        }
      }

      // Remove from discovery feed caches
      for (const filter of filters) {
        const cacheKey = `${this.CACHE_KEYS.DISCOVERY_FEED}_${filter}`;
        const cachedData = await AsyncStorage.getItem(cacheKey);
        
        if (cachedData) {
          const cachedFeed: CachedFeed = JSON.parse(cachedData);
          cachedFeed.posts = cachedFeed.posts.filter(post => post.id !== postId);
          await AsyncStorage.setItem(cacheKey, JSON.stringify(cachedFeed));
        }
      }

      // Remove from trending cache
      const trendingData = await AsyncStorage.getItem(this.CACHE_KEYS.TRENDING_POSTS);
      if (trendingData) {
        const cachedFeed: CachedFeed = JSON.parse(trendingData);
        cachedFeed.posts = cachedFeed.posts.filter(post => post.id !== postId);
        await AsyncStorage.setItem(this.CACHE_KEYS.TRENDING_POSTS, JSON.stringify(cachedFeed));
      }
    } catch (error) {
      console.error('Error removing cached post:', error);
    }
  }

  /**
   * Get cache statistics
   */
  static async getCacheStats(): Promise<{
    nearbyFeedSize: number;
    discoveryFeedSize: number;
    trendingSize: number;
    totalSize: number;
  }> {
    try {
      const filters = ['all', 'vendors', 'foodies', 'trending'];
      let nearbyFeedSize = 0;
      let discoveryFeedSize = 0;
      let trendingSize = 0;

      // Count nearby feed cache sizes
      for (const filter of filters) {
        const cachedData = await AsyncStorage.getItem(`${this.CACHE_KEYS.NEARBY_FEED}_${filter}`);
        if (cachedData) {
          const cachedFeed: CachedFeed = JSON.parse(cachedData);
          nearbyFeedSize += cachedFeed.posts.length;
        }
      }

      // Count discovery feed cache sizes
      for (const filter of filters) {
        const cachedData = await AsyncStorage.getItem(`${this.CACHE_KEYS.DISCOVERY_FEED}_${filter}`);
        if (cachedData) {
          const cachedFeed: CachedFeed = JSON.parse(cachedData);
          discoveryFeedSize += cachedFeed.posts.length;
        }
      }

      // Count trending cache size
      const trendingData = await AsyncStorage.getItem(this.CACHE_KEYS.TRENDING_POSTS);
      if (trendingData) {
        const cachedFeed: CachedFeed = JSON.parse(trendingData);
        trendingSize = cachedFeed.posts.length;
      }

      return {
        nearbyFeedSize,
        discoveryFeedSize,
        trendingSize,
        totalSize: nearbyFeedSize + discoveryFeedSize + trendingSize,
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return {
        nearbyFeedSize: 0,
        discoveryFeedSize: 0,
        trendingSize: 0,
        totalSize: 0,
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

export default FeedCacheService;