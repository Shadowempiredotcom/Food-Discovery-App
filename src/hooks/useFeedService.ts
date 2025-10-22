import { useState, useCallback, useRef } from 'react';
import { FeedService, FeedRequest, FeedResponse } from '../services/feedService';
import { FoodPost } from '../types';
import { useAuth } from './useAuth';
import { useLocationService } from './useLocationService';

export interface FeedState {
  posts: FoodPost[];
  isLoading: boolean;
  isRefreshing: boolean;
  hasMore: boolean;
  error: string | null;
  lastUpdated: Date | null;
  algorithmInfo?: FeedResponse['algorithm_info'];
}

export interface UseFeedServiceReturn {
  nearbyFeed: FeedState;
  discoveryFeed: FeedState;
  trendingPosts: FoodPost[];
  loadNearbyFeed: (refresh?: boolean, filter?: string) => Promise<void>;
  loadDiscoveryFeed: (refresh?: boolean, filter?: string) => Promise<void>;
  loadTrendingPosts: () => Promise<void>;
  loadMoreNearby: () => Promise<void>;
  loadMoreDiscovery: () => Promise<void>;
  refreshNearbyFeed: () => Promise<void>;
  refreshDiscoveryFeed: () => Promise<void>;
  clearError: (feedType: 'nearby' | 'discovery') => void;
  clearFeeds: () => void;
}

export const useFeedService = (): UseFeedServiceReturn => {
  const { user } = useAuth();
  const { getCurrentLocation, lastKnownLocation } = useLocationService();

  const [nearbyFeed, setNearbyFeed] = useState<FeedState>({
    posts: [],
    isLoading: false,
    isRefreshing: false,
    hasMore: false,
    error: null,
    lastUpdated: null,
  });

  const [discoveryFeed, setDiscoveryFeed] = useState<FeedState>({
    posts: [],
    isLoading: false,
    isRefreshing: false,
    hasMore: false,
    error: null,
    lastUpdated: null,
  });

  const [trendingPosts, setTrendingPosts] = useState<FoodPost[]>([]);

  // Keep track of current requests to prevent duplicate calls
  const nearbyRequestRef = useRef<AbortController | null>(null);
  const discoveryRequestRef = useRef<AbortController | null>(null);

  const setNearbyLoading = useCallback((isLoading: boolean, isRefreshing: boolean = false) => {
    setNearbyFeed(prev => ({ ...prev, isLoading, isRefreshing }));
  }, []);

  const setDiscoveryLoading = useCallback((isLoading: boolean, isRefreshing: boolean = false) => {
    setDiscoveryFeed(prev => ({ ...prev, isLoading, isRefreshing }));
  }, []);

  const setNearbyError = useCallback((error: string | null) => {
    setNearbyFeed(prev => ({ ...prev, error, isLoading: false, isRefreshing: false }));
  }, []);

  const setDiscoveryError = useCallback((error: string | null) => {
    setDiscoveryFeed(prev => ({ ...prev, error, isLoading: false, isRefreshing: false }));
  }, []);

  const clearError = useCallback((feedType: 'nearby' | 'discovery') => {
    if (feedType === 'nearby') {
      setNearbyError(null);
    } else {
      setDiscoveryError(null);
    }
  }, [setNearbyError, setDiscoveryError]);

  const clearFeeds = useCallback(() => {
    setNearbyFeed({
      posts: [],
      isLoading: false,
      isRefreshing: false,
      hasMore: false,
      error: null,
      lastUpdated: null,
    });
    setDiscoveryFeed({
      posts: [],
      isLoading: false,
      isRefreshing: false,
      hasMore: false,
      error: null,
      lastUpdated: null,
    });
    setTrendingPosts([]);
  }, []);

  const loadNearbyFeed = useCallback(async (
    refresh: boolean = false,
    filter: string = 'all'
  ): Promise<void> => {
    // Cancel any existing request
    if (nearbyRequestRef.current) {
      nearbyRequestRef.current.abort();
    }

    try {
      setNearbyLoading(true, refresh);
      setNearbyError(null);

      // Get current location
      let location = lastKnownLocation;
      try {
        const currentLocation = await getCurrentLocation();
        if (currentLocation) {
          location = currentLocation.coords;
        }
      } catch (locationError) {
        console.warn('Could not get current location, using last known:', locationError);
      }

      if (!location) {
        throw new Error('Location is required for nearby feed. Please enable location services.');
      }

      const request: FeedRequest = {
        user_id: user?.id,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        limit: 20,
        offset: refresh ? 0 : nearbyFeed.posts.length,
        filter: filter as any,
      };

      const response = await FeedService.generateNearbyFeed(request);

      setNearbyFeed(prev => ({
        ...prev,
        posts: refresh ? response.posts : [...prev.posts, ...response.posts],
        hasMore: response.has_more,
        isLoading: false,
        isRefreshing: false,
        lastUpdated: new Date(),
        algorithmInfo: response.algorithm_info,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load nearby feed';
      setNearbyError(errorMessage);
    }
  }, [user, lastKnownLocation, getCurrentLocation, nearbyFeed.posts.length, setNearbyLoading, setNearbyError]);

  const loadDiscoveryFeed = useCallback(async (
    refresh: boolean = false,
    filter: string = 'all'
  ): Promise<void> => {
    // Cancel any existing request
    if (discoveryRequestRef.current) {
      discoveryRequestRef.current.abort();
    }

    try {
      setDiscoveryLoading(true, refresh);
      setDiscoveryError(null);

      // Get current location (optional for discovery feed)
      let location = lastKnownLocation;
      try {
        const currentLocation = await getCurrentLocation();
        if (currentLocation) {
          location = currentLocation.coords;
        }
      } catch (locationError) {
        // Location is optional for discovery feed
        console.warn('Could not get current location for discovery feed:', locationError);
      }

      const request: FeedRequest = {
        user_id: user?.id,
        location: location ? {
          latitude: location.latitude,
          longitude: location.longitude,
        } : undefined,
        limit: 20,
        offset: refresh ? 0 : discoveryFeed.posts.length,
        filter: filter as any,
      };

      const response = await FeedService.generateDiscoveryFeed(request);

      setDiscoveryFeed(prev => ({
        ...prev,
        posts: refresh ? response.posts : [...prev.posts, ...response.posts],
        hasMore: response.has_more,
        isLoading: false,
        isRefreshing: false,
        lastUpdated: new Date(),
        algorithmInfo: response.algorithm_info,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load discovery feed';
      setDiscoveryError(errorMessage);
    }
  }, [user, lastKnownLocation, getCurrentLocation, discoveryFeed.posts.length, setDiscoveryLoading, setDiscoveryError]);

  const loadTrendingPosts = useCallback(async (): Promise<void> => {
    try {
      // Get current location (optional for trending)
      let location = lastKnownLocation;
      try {
        const currentLocation = await getCurrentLocation();
        if (currentLocation) {
          location = currentLocation.coords;
        }
      } catch (locationError) {
        console.warn('Could not get current location for trending posts:', locationError);
      }

      const trending = await FeedService.getTrendingPosts(
        location ? {
          latitude: location.latitude,
          longitude: location.longitude,
        } : undefined,
        10, // 10km radius for trending
        10, // Limit to 10 trending posts
        user?.id
      );

      setTrendingPosts(trending);
    } catch (error) {
      console.error('Error loading trending posts:', error);
      // Don't set error state for trending posts as it's not critical
    }
  }, [user, lastKnownLocation, getCurrentLocation]);

  const loadMoreNearby = useCallback(async (): Promise<void> => {
    if (nearbyFeed.isLoading || !nearbyFeed.hasMore) {
      return;
    }

    await loadNearbyFeed(false);
  }, [nearbyFeed.isLoading, nearbyFeed.hasMore, loadNearbyFeed]);

  const loadMoreDiscovery = useCallback(async (): Promise<void> => {
    if (discoveryFeed.isLoading || !discoveryFeed.hasMore) {
      return;
    }

    await loadDiscoveryFeed(false);
  }, [discoveryFeed.isLoading, discoveryFeed.hasMore, loadDiscoveryFeed]);

  const refreshNearbyFeed = useCallback(async (): Promise<void> => {
    await loadNearbyFeed(true);
  }, [loadNearbyFeed]);

  const refreshDiscoveryFeed = useCallback(async (): Promise<void> => {
    await loadDiscoveryFeed(true);
  }, [loadDiscoveryFeed]);

  return {
    nearbyFeed,
    discoveryFeed,
    trendingPosts,
    loadNearbyFeed,
    loadDiscoveryFeed,
    loadTrendingPosts,
    loadMoreNearby,
    loadMoreDiscovery,
    refreshNearbyFeed,
    refreshDiscoveryFeed,
    clearError,
    clearFeeds,
  };
};

export default useFeedService;