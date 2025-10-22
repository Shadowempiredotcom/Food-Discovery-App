import { useState, useCallback, useEffect } from 'react';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './useAuth';
import { useCurrentLocation } from './useLocationService';

export type FeedType = 'nearby' | 'discovery';
export type FeedFilter = 'all' | 'vendors' | 'foodies' | 'trending';

interface FeedNavigationState {
  currentFeed: FeedType;
  nearbyFilter: FeedFilter;
  discoveryFilter: FeedFilter;
  lastActiveTab: FeedType;
  hasLocationPermission: boolean;
  canAccessNearbyFeed: boolean;
  isInitialized: boolean;
}

interface UseFeedNavigationReturn {
  state: FeedNavigationState;
  switchToFeed: (feedType: FeedType) => void;
  setNearbyFilter: (filter: FeedFilter) => void;
  setDiscoveryFilter: (filter: FeedFilter) => void;
  getCurrentFilter: () => FeedFilter;
  resetToDefaults: () => void;
  canAccessNearbyFeed: boolean;
}

const STORAGE_KEYS = {
  LAST_ACTIVE_TAB: '@feed_navigation_last_active_tab',
  NEARBY_FILTER: '@feed_navigation_nearby_filter',
  DISCOVERY_FILTER: '@feed_navigation_discovery_filter',
} as const;

export const useFeedNavigation = (): UseFeedNavigationReturn => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const { hasPermission: hasLocationPermission } = useCurrentLocation();

  const [state, setState] = useState<FeedNavigationState>({
    currentFeed: 'nearby',
    nearbyFilter: 'all',
    discoveryFilter: 'all',
    lastActiveTab: 'nearby',
    hasLocationPermission: false,
    canAccessNearbyFeed: false,
    isInitialized: false,
  });

  // Initialize state from storage and route
  useEffect(() => {
    const initializeState = async () => {
      try {
        // Load saved preferences
        const [lastActiveTab, nearbyFilter, discoveryFilter] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.LAST_ACTIVE_TAB),
          AsyncStorage.getItem(STORAGE_KEYS.NEARBY_FILTER),
          AsyncStorage.getItem(STORAGE_KEYS.DISCOVERY_FILTER),
        ]);

        // Determine current feed from route
        const routeName = route.name;
        let currentFeed: FeedType = 'nearby';
        
        if (routeName === 'DiscoveryFeed') {
          currentFeed = 'discovery';
        } else if (routeName === 'NearbyFeed') {
          currentFeed = 'nearby';
        } else if (lastActiveTab) {
          currentFeed = lastActiveTab as FeedType;
        }

        const canAccess = user && (hasLocationPermission || false);
        
        setState(prev => ({
          ...prev,
          currentFeed,
          nearbyFilter: (nearbyFilter as FeedFilter) || 'all',
          discoveryFilter: (discoveryFilter as FeedFilter) || 'all',
          lastActiveTab: (lastActiveTab as FeedType) || 'nearby',
          hasLocationPermission: hasLocationPermission || false,
          canAccessNearbyFeed: canAccess,
          isInitialized: true,
        }));
      } catch (error) {
        console.error('Error initializing feed navigation state:', error);
        setState(prev => ({ ...prev, isInitialized: true }));
      }
    };

    initializeState();
  }, [route.name, hasLocationPermission]);

  // Update location permission state
  useEffect(() => {
    const canAccess = user && (hasLocationPermission || false);
    setState(prev => ({
      ...prev,
      hasLocationPermission: hasLocationPermission || false,
      canAccessNearbyFeed: canAccess,
    }));
  }, [hasLocationPermission, user]);

  // Save state changes to storage
  useEffect(() => {
    if (!state.isInitialized) return;

    const saveState = async () => {
      try {
        await Promise.all([
          AsyncStorage.setItem(STORAGE_KEYS.LAST_ACTIVE_TAB, state.lastActiveTab),
          AsyncStorage.setItem(STORAGE_KEYS.NEARBY_FILTER, state.nearbyFilter),
          AsyncStorage.setItem(STORAGE_KEYS.DISCOVERY_FILTER, state.discoveryFilter),
        ]);
      } catch (error) {
        console.error('Error saving feed navigation state:', error);
      }
    };

    saveState();
  }, [state.lastActiveTab, state.nearbyFilter, state.discoveryFilter, state.isInitialized]);

  const switchToFeed = useCallback((feedType: FeedType) => {
    setState(prev => ({
      ...prev,
      currentFeed: feedType,
      lastActiveTab: feedType,
    }));

    // Navigate to the appropriate screen
    if (feedType === 'nearby') {
      navigation.navigate('NearbyFeed' as never);
    } else {
      navigation.navigate('DiscoveryFeed' as never);
    }
  }, [navigation]);

  const setNearbyFilter = useCallback((filter: FeedFilter) => {
    setState(prev => ({
      ...prev,
      nearbyFilter: filter,
    }));
  }, []);

  const setDiscoveryFilter = useCallback((filter: FeedFilter) => {
    setState(prev => ({
      ...prev,
      discoveryFilter: filter,
    }));
  }, []);

  const getCurrentFilter = useCallback((): FeedFilter => {
    return state.currentFeed === 'nearby' ? state.nearbyFilter : state.discoveryFilter;
  }, [state.currentFeed, state.nearbyFilter, state.discoveryFilter]);

  const resetToDefaults = useCallback(() => {
    setState(prev => ({
      ...prev,
      nearbyFilter: 'all',
      discoveryFilter: 'all',
    }));
  }, []);

  // Auto-switch to discovery if nearby is not accessible
  useEffect(() => {
    if (state.isInitialized && state.currentFeed === 'nearby' && !state.canAccessNearbyFeed) {
      switchToFeed('discovery');
    }
  }, [state.isInitialized, state.currentFeed, state.canAccessNearbyFeed, switchToFeed]);

  return {
    state,
    switchToFeed,
    setNearbyFilter,
    setDiscoveryFilter,
    getCurrentFilter,
    resetToDefaults,
    canAccessNearbyFeed: state.canAccessNearbyFeed,
  };
};

export default useFeedNavigation;