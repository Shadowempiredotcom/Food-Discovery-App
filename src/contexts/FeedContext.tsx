import React, { createContext, useContext, useCallback, useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useFeedService } from '../hooks/useFeedService';
import { useSocialInteractions } from '../hooks/useSocialInteractions';
import { FeedCacheService } from '../services/feedCacheService';
import { useAuth } from '../hooks/useAuth';

interface FeedContextType {
  // Feed service methods and state
  nearbyFeed: ReturnType<typeof useFeedService>['nearbyFeed'];
  discoveryFeed: ReturnType<typeof useFeedService>['discoveryFeed'];
  trendingPosts: ReturnType<typeof useFeedService>['trendingPosts'];
  loadNearbyFeed: ReturnType<typeof useFeedService>['loadNearbyFeed'];
  loadDiscoveryFeed: ReturnType<typeof useFeedService>['loadDiscoveryFeed'];
  loadTrendingPosts: ReturnType<typeof useFeedService>['loadTrendingPosts'];
  loadMoreNearby: ReturnType<typeof useFeedService>['loadMoreNearby'];
  loadMoreDiscovery: ReturnType<typeof useFeedService>['loadMoreDiscovery'];
  refreshNearbyFeed: ReturnType<typeof useFeedService>['refreshNearbyFeed'];
  refreshDiscoveryFeed: ReturnType<typeof useFeedService>['refreshDiscoveryFeed'];
  clearError: ReturnType<typeof useFeedService>['clearError'];
  clearFeeds: ReturnType<typeof useFeedService>['clearFeeds'];
  
  // Social interaction methods
  likePost: (postId: string, currentlyLiked: boolean) => Promise<void>;
  savePost: (postId: string, currentlySaved: boolean) => Promise<void>;
  
  // Cache management
  invalidateCache: () => Promise<void>;
  getCacheStats: () => Promise<any>;
}

const FeedContext = createContext<FeedContextType | undefined>(undefined);

interface FeedProviderProps {
  children: React.ReactNode;
}

export const FeedProvider: React.FC<FeedProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const feedService = useFeedService();
  const { likePost: likePostService, savePost: savePostService } = useSocialInteractions();

  // Handle app state changes for cache management
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // App became active, refresh feeds if they're stale
        const now = Date.now();
        const staleThreshold = 5 * 60 * 1000; // 5 minutes

        if (feedService.nearbyFeed.lastUpdated) {
          const timeSinceUpdate = now - feedService.nearbyFeed.lastUpdated.getTime();
          if (timeSinceUpdate > staleThreshold) {
            feedService.refreshNearbyFeed();
          }
        }

        if (feedService.discoveryFeed.lastUpdated) {
          const timeSinceUpdate = now - feedService.discoveryFeed.lastUpdated.getTime();
          if (timeSinceUpdate > staleThreshold) {
            feedService.refreshDiscoveryFeed();
          }
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [feedService]);

  // Enhanced like post with cache updates
  const likePost = useCallback(async (postId: string, currentlyLiked: boolean) => {
    try {
      // Optimistically update the UI
      const newLikedState = !currentlyLiked;
      const likeCountDelta = newLikedState ? 1 : -1;

      // Update cache immediately for better UX
      await FeedCacheService.updateCachedPost(postId, {
        is_liked: newLikedState,
        like_count: Math.max(0, (feedService.nearbyFeed.posts.find(p => p.id === postId)?.like_count || 0) + likeCountDelta),
      });

      // Perform the actual like/unlike operation
      await likePostService(postId, currentlyLiked);
    } catch (error) {
      // Revert optimistic update on error
      await FeedCacheService.updateCachedPost(postId, {
        is_liked: currentlyLiked,
        like_count: feedService.nearbyFeed.posts.find(p => p.id === postId)?.like_count || 0,
      });
      throw error;
    }
  }, [likePostService, feedService.nearbyFeed.posts]);

  // Enhanced save post with cache updates
  const savePost = useCallback(async (postId: string, currentlySaved: boolean) => {
    try {
      // Optimistically update the UI
      const newSavedState = !currentlySaved;

      // Update cache immediately for better UX
      await FeedCacheService.updateCachedPost(postId, {
        is_saved: newSavedState,
      });

      // Perform the actual save/unsave operation
      await savePostService(postId, currentlySaved);
    } catch (error) {
      // Revert optimistic update on error
      await FeedCacheService.updateCachedPost(postId, {
        is_saved: currentlySaved,
      });
      throw error;
    }
  }, [savePostService]);

  // Cache management functions
  const invalidateCache = useCallback(async () => {
    try {
      await FeedCacheService.invalidateAllCaches();
      feedService.clearFeeds();
    } catch (error) {
      console.error('Error invalidating cache:', error);
    }
  }, [feedService]);

  const getCacheStats = useCallback(async () => {
    try {
      return await FeedCacheService.getCacheStats();
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return null;
    }
  }, []);

  // Clear feeds when user logs out
  useEffect(() => {
    if (!user) {
      feedService.clearFeeds();
      invalidateCache();
    }
  }, [user, feedService, invalidateCache]);

  const contextValue: FeedContextType = {
    // Feed service state and methods
    nearbyFeed: feedService.nearbyFeed,
    discoveryFeed: feedService.discoveryFeed,
    trendingPosts: feedService.trendingPosts,
    loadNearbyFeed: feedService.loadNearbyFeed,
    loadDiscoveryFeed: feedService.loadDiscoveryFeed,
    loadTrendingPosts: feedService.loadTrendingPosts,
    loadMoreNearby: feedService.loadMoreNearby,
    loadMoreDiscovery: feedService.loadMoreDiscovery,
    refreshNearbyFeed: feedService.refreshNearbyFeed,
    refreshDiscoveryFeed: feedService.refreshDiscoveryFeed,
    clearError: feedService.clearError,
    clearFeeds: feedService.clearFeeds,
    
    // Enhanced social interactions
    likePost,
    savePost,
    
    // Cache management
    invalidateCache,
    getCacheStats,
  };

  return (
    <FeedContext.Provider value={contextValue}>
      {children}
    </FeedContext.Provider>
  );
};

export const useFeedContext = (): FeedContextType => {
  const context = useContext(FeedContext);
  if (context === undefined) {
    throw new Error('useFeedContext must be used within a FeedProvider');
  }
  return context;
};

export default FeedContext;