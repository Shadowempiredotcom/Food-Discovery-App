import { useCallback, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useQueryClient } from '@tanstack/react-query';
import { 
  useNearbyFeedQuery, 
  useDiscoveryFeedQuery, 
  useTrendingPostsQuery,
  FEED_QUERY_KEYS,
  getFlattenedPosts,
} from './useFeedQuery';
import { useOfflineFeed } from './useOfflineFeed';
import { useFeedNavigation, FeedType, FeedFilter } from './useFeedNavigation';
import { FeedErrorHandler } from '../utils/feedErrorHandler';
import { FeedCacheService } from '../services/feedCacheService';
import { FoodPost } from '../types';

interface FeedStateManagerState {
  isOnline: boolean;
  isRefreshing: boolean;
  lastRefreshTime: Date | null;
  error: string | null;
  retryCount: number;
}

interface UseFeedStateManagerReturn {
  // State
  state: FeedStateManagerState;
  
  // Feed data
  nearbyPosts: FoodPost[];
  discoveryPosts: FoodPost[];
  trendingPosts: FoodPost[];
  
  // Loading states
  isNearbyLoading: boolean;
  isDiscoveryLoading: boolean;
  isTrendingLoading: boolean;
  
  // Actions
  refreshCurrentFeed: () => Promise<void>;
  refreshAllFeeds: () => Promise<void>;
  loadMoreCurrentFeed: () => Promise<void>;
  retryFailedOperation: () => Promise<void>;
  clearError: () => void;
  
  // Offline capabilities
  switchToOfflineMode: () => void;
  syncWhenOnline: () => Promise<void>;
  
  // Cache management
  invalidateCache: () => Promise<void>;
  preloadNextPage: () => Promise<void>;
}

export const useFeedStateManager = (): UseFeedStateManagerReturn => {
  const queryClient = useQueryClient();
  const { state: navState, getCurrentFilter } = useFeedNavigation();
  const offlineFeed = useOfflineFeed();

  const [state, setState] = useState<FeedStateManagerState>({
    isOnline: true,
    isRefreshing: false,
    lastRefreshTime: null,
    error: null,
    retryCount: 0,
  });

  // React Query hooks for each feed type
  const nearbyQuery = useNearbyFeedQuery(navState.nearbyFilter, {
    enabled: navState.canAccessNearbyFeed && state.isOnline,
  });

  const discoveryQuery = useDiscoveryFeedQuery(navState.discoveryFilter, {
    enabled: state.isOnline,
  });

  const trendingQuery = useTrendingPostsQuery({
    enabled: state.isOnline,
  });

  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(networkState => {
      const isOnline = networkState.isConnected || false;
      
      setState(prev => ({ ...prev, isOnline }));

      if (isOnline && !state.isOnline) {
        // Coming back online - sync data
        syncWhenOnline();
      } else if (!isOnline) {
        // Going offline - switch to offline mode
        switchToOfflineMode();
      }
    });

    return unsubscribe;
  }, []);

  // Monitor app state for background refresh
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && state.isOnline) {
        const now = new Date();
        const staleThreshold = 5 * 60 * 1000; // 5 minutes
        
        if (state.lastRefreshTime) {
          const timeSinceRefresh = now.getTime() - state.lastRefreshTime.getTime();
          if (timeSinceRefresh > staleThreshold) {
            refreshCurrentFeed();
          }
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [state.isOnline, state.lastRefreshTime]);

  // Extract posts from queries
  const nearbyPosts = state.isOnline 
    ? getFlattenedPosts(nearbyQuery.data) 
    : offlineFeed.state.nearbyPosts;

  const discoveryPosts = state.isOnline 
    ? getFlattenedPosts(discoveryQuery.data) 
    : offlineFeed.state.discoveryPosts;

  const trendingPosts = state.isOnline 
    ? (trendingQuery.data || []) 
    : offlineFeed.state.trendingPosts;

  // Loading states
  const isNearbyLoading = nearbyQuery.isLoading || nearbyQuery.isFetching;
  const isDiscoveryLoading = discoveryQuery.isLoading || discoveryQuery.isFetching;
  const isTrendingLoading = trendingQuery.isLoading || trendingQuery.isFetching;

  // Handle errors from queries
  useEffect(() => {
    const errors = [nearbyQuery.error, discoveryQuery.error, trendingQuery.error]
      .filter(Boolean);
    
    if (errors.length > 0) {
      const error = errors[0] as Error;
      setState(prev => ({ 
        ...prev, 
        error: error.message,
        retryCount: prev.retryCount + 1,
      }));
      
      FeedErrorHandler.logError(error, 'feed_state_manager');
    }
  }, [nearbyQuery.error, discoveryQuery.error, trendingQuery.error]);

  const refreshCurrentFeed = useCallback(async () => {
    if (!state.isOnline) return;

    setState(prev => ({ ...prev, isRefreshing: true, error: null }));

    try {
      const currentFeed = navState.currentFeed;
      
      if (currentFeed === 'nearby' && navState.canAccessNearbyFeed) {
        await nearbyQuery.refetch();
      } else {
        await discoveryQuery.refetch();
      }
      
      // Also refresh trending posts
      await trendingQuery.refetch();
      
      setState(prev => ({ 
        ...prev, 
        isRefreshing: false, 
        lastRefreshTime: new Date(),
        retryCount: 0,
      }));
    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        isRefreshing: false,
        error: error instanceof Error ? error.message : 'Refresh failed',
      }));
      
      FeedErrorHandler.logError(error, 'refresh_current_feed');
    }
  }, [state.isOnline, navState.currentFeed, navState.canAccessNearbyFeed, nearbyQuery, discoveryQuery, trendingQuery]);

  const refreshAllFeeds = useCallback(async () => {
    if (!state.isOnline) return;

    setState(prev => ({ ...prev, isRefreshing: true, error: null }));

    try {
      const promises = [trendingQuery.refetch()];
      
      if (navState.canAccessNearbyFeed) {
        promises.push(nearbyQuery.refetch());
      }
      
      promises.push(discoveryQuery.refetch());
      
      await Promise.all(promises);
      
      setState(prev => ({ 
        ...prev, 
        isRefreshing: false, 
        lastRefreshTime: new Date(),
        retryCount: 0,
      }));
    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        isRefreshing: false,
        error: error instanceof Error ? error.message : 'Refresh failed',
      }));
      
      FeedErrorHandler.logError(error, 'refresh_all_feeds');
    }
  }, [state.isOnline, navState.canAccessNearbyFeed, nearbyQuery, discoveryQuery, trendingQuery]);

  const loadMoreCurrentFeed = useCallback(async () => {
    if (!state.isOnline) return;

    try {
      const currentFeed = navState.currentFeed;
      
      if (currentFeed === 'nearby' && navState.canAccessNearbyFeed) {
        if (nearbyQuery.hasNextPage && !nearbyQuery.isFetchingNextPage) {
          await nearbyQuery.fetchNextPage();
        }
      } else {
        if (discoveryQuery.hasNextPage && !discoveryQuery.isFetchingNextPage) {
          await discoveryQuery.fetchNextPage();
        }
      }
    } catch (error) {
      setState(prev => ({ 
        ...prev,
        error: error instanceof Error ? error.message : 'Load more failed',
      }));
      
      FeedErrorHandler.logError(error, 'load_more_current_feed');
    }
  }, [state.isOnline, navState.currentFeed, navState.canAccessNearbyFeed, nearbyQuery, discoveryQuery]);

  const retryFailedOperation = useCallback(async () => {
    setState(prev => ({ ...prev, error: null }));
    
    const retryStrategy = FeedErrorHandler.getRetryStrategy(state.error);
    
    if (retryStrategy.shouldRetry && state.retryCount < retryStrategy.maxRetries) {
      setTimeout(() => {
        refreshCurrentFeed();
      }, retryStrategy.retryDelay);
    }
  }, [state.error, state.retryCount, refreshCurrentFeed]);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null, retryCount: 0 }));
  }, []);

  const switchToOfflineMode = useCallback(() => {
    offlineFeed.loadOfflineFeeds();
  }, [offlineFeed]);

  const syncWhenOnline = useCallback(async () => {
    if (!state.isOnline) return;

    try {
      // Invalidate all queries to force fresh data
      await queryClient.invalidateQueries({ queryKey: ['feed'] });
      
      // Refresh current feed
      await refreshCurrentFeed();
      
      // Sync offline changes if any
      await offlineFeed.syncWhenOnline();
    } catch (error) {
      FeedErrorHandler.logError(error, 'sync_when_online');
    }
  }, [state.isOnline, queryClient, refreshCurrentFeed, offlineFeed]);

  const invalidateCache = useCallback(async () => {
    try {
      // Clear React Query cache
      await queryClient.invalidateQueries({ queryKey: ['feed'] });
      
      // Clear offline cache
      await FeedCacheService.invalidateAllCaches();
      
      // Clear offline feed state
      await offlineFeed.clearOfflineData();
      
      setState(prev => ({ 
        ...prev, 
        lastRefreshTime: null,
        error: null,
        retryCount: 0,
      }));
    } catch (error) {
      FeedErrorHandler.logError(error, 'invalidate_cache');
    }
  }, [queryClient, offlineFeed]);

  const preloadNextPage = useCallback(async () => {
    if (!state.isOnline) return;

    try {
      const currentFeed = navState.currentFeed;
      
      if (currentFeed === 'nearby' && navState.canAccessNearbyFeed) {
        if (nearbyQuery.hasNextPage && !nearbyQuery.isFetchingNextPage) {
          nearbyQuery.fetchNextPage();
        }
      } else {
        if (discoveryQuery.hasNextPage && !discoveryQuery.isFetchingNextPage) {
          discoveryQuery.fetchNextPage();
        }
      }
    } catch (error) {
      // Preloading failures are not critical, just log them
      FeedErrorHandler.logError(error, 'preload_next_page');
    }
  }, [state.isOnline, navState.currentFeed, navState.canAccessNearbyFeed, nearbyQuery, discoveryQuery]);

  return {
    // State
    state,
    
    // Feed data
    nearbyPosts,
    discoveryPosts,
    trendingPosts,
    
    // Loading states
    isNearbyLoading,
    isDiscoveryLoading,
    isTrendingLoading,
    
    // Actions
    refreshCurrentFeed,
    refreshAllFeeds,
    loadMoreCurrentFeed,
    retryFailedOperation,
    clearError,
    
    // Offline capabilities
    switchToOfflineMode,
    syncWhenOnline,
    
    // Cache management
    invalidateCache,
    preloadNextPage,
  };
};

export default useFeedStateManager;