import { useState, useEffect, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { FeedCacheService } from '../services/feedCacheService';
import { FoodPost } from '../types';
import { useCurrentLocation } from './useLocationService';

interface OfflineFeedState {
  isOffline: boolean;
  nearbyPosts: FoodPost[];
  discoveryPosts: FoodPost[];
  trendingPosts: FoodPost[];
  lastSyncTime: Date | null;
  hasOfflineData: boolean;
}

interface UseOfflineFeedReturn {
  state: OfflineFeedState;
  loadOfflineFeeds: () => Promise<void>;
  syncWhenOnline: () => Promise<void>;
  clearOfflineData: () => Promise<void>;
}

export const useOfflineFeed = (): UseOfflineFeedReturn => {
  const { location: lastKnownLocation } = useCurrentLocation();
  const [state, setState] = useState<OfflineFeedState>({
    isOffline: false,
    nearbyPosts: [],
    discoveryPosts: [],
    trendingPosts: [],
    lastSyncTime: null,
    hasOfflineData: false,
  });

  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(networkState => {
      const isOffline = !networkState.isConnected;
      
      setState(prev => ({ ...prev, isOffline }));

      // Load offline data when going offline
      if (isOffline) {
        loadOfflineFeeds();
      }
      
      // Sync when coming back online
      if (!isOffline && prev.isOffline) {
        syncWhenOnline();
      }
    });

    return unsubscribe;
  }, []);

  const loadOfflineFeeds = useCallback(async () => {
    try {
      const [nearbyCache, discoveryCache, trendingCache] = await Promise.all([
        lastKnownLocation 
          ? FeedCacheService.getCachedNearbyFeed(lastKnownLocation, 'all')
          : null,
        FeedCacheService.getCachedDiscoveryFeed('all'),
        FeedCacheService.getCachedTrendingPosts(),
      ]);

      const nearbyPosts = nearbyCache?.posts || [];
      const discoveryPosts = discoveryCache?.posts || [];
      const trendingPosts = trendingCache || [];

      const hasOfflineData = nearbyPosts.length > 0 || discoveryPosts.length > 0 || trendingPosts.length > 0;
      const lastSyncTime = nearbyCache?.timestamp || discoveryCache?.timestamp 
        ? new Date(Math.max(nearbyCache?.timestamp || 0, discoveryCache?.timestamp || 0))
        : null;

      setState(prev => ({
        ...prev,
        nearbyPosts,
        discoveryPosts,
        trendingPosts,
        hasOfflineData,
        lastSyncTime,
      }));
    } catch (error) {
      console.error('Error loading offline feeds:', error);
    }
  }, [lastKnownLocation]);

  const syncWhenOnline = useCallback(async () => {
    try {
      // This would trigger a refresh of all feeds when coming back online
      // The actual implementation would depend on how the feed hooks are structured
      console.log('Syncing feeds after coming back online...');
      
      // Update last sync time
      setState(prev => ({
        ...prev,
        lastSyncTime: new Date(),
      }));
    } catch (error) {
      console.error('Error syncing feeds:', error);
    }
  }, []);

  const clearOfflineData = useCallback(async () => {
    try {
      await FeedCacheService.invalidateAllCaches();
      
      setState(prev => ({
        ...prev,
        nearbyPosts: [],
        discoveryPosts: [],
        trendingPosts: [],
        hasOfflineData: false,
        lastSyncTime: null,
      }));
    } catch (error) {
      console.error('Error clearing offline data:', error);
    }
  }, []);

  // Load offline data on mount
  useEffect(() => {
    loadOfflineFeeds();
  }, [loadOfflineFeeds]);

  return {
    state,
    loadOfflineFeeds,
    syncWhenOnline,
    clearOfflineData,
  };
};