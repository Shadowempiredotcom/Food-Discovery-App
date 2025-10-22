import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { PostList } from '../../components/post';
import { useFeedService } from '../../hooks/useFeedService';
import { useSocialInteractions } from '../../hooks/useSocialInteractions';
import { useLocationService } from '../../hooks/useLocationService';

type FeedFilter = 'all' | 'vendors' | 'foodies' | 'trending';

const FILTER_OPTIONS: { key: FeedFilter; label: string; icon: string }[] = [
  { key: 'all', label: 'All', icon: 'grid-outline' },
  { key: 'vendors', label: 'Vendors', icon: 'storefront-outline' },
  { key: 'foodies', label: 'Foodies', icon: 'people-outline' },
  { key: 'trending', label: 'Trending', icon: 'trending-up-outline' },
];

export default function NearbyFeedScreen() {
  const navigation = useNavigation();
  const { nearbyFeed, loadNearbyFeed, loadMoreNearby, refreshNearbyFeed, clearError } = useFeedService();
  const { likePost, savePost } = useSocialInteractions();
  const { hasLocationPermission, requestLocationPermission, getCurrentLocation } = useLocationService();

  const [selectedFilter, setSelectedFilter] = useState<FeedFilter>('all');
  const [locationStatus, setLocationStatus] = useState<'checking' | 'granted' | 'denied' | 'unavailable'>('checking');

  // Check location permission on mount and focus
  useFocusEffect(
    useCallback(() => {
      checkLocationAndLoadFeed();
    }, [selectedFilter])
  );

  const checkLocationAndLoadFeed = async () => {
    try {
      setLocationStatus('checking');
      
      const hasPermission = await hasLocationPermission();
      if (!hasPermission) {
        const granted = await requestLocationPermission();
        if (!granted) {
          setLocationStatus('denied');
          return;
        }
      }

      // Try to get current location
      try {
        await getCurrentLocation();
        setLocationStatus('granted');
        await loadNearbyFeed(true, selectedFilter);
      } catch (locationError) {
        console.error('Location error:', locationError);
        setLocationStatus('unavailable');
      }
    } catch (error) {
      console.error('Error checking location:', error);
      setLocationStatus('unavailable');
    }
  };

  const handleFilterChange = (filter: FeedFilter) => {
    if (filter === selectedFilter) return;
    
    setSelectedFilter(filter);
    if (locationStatus === 'granted') {
      loadNearbyFeed(true, filter);
    }
  };

  const handleRefresh = async () => {
    if (locationStatus === 'granted') {
      await refreshNearbyFeed();
    } else {
      await checkLocationAndLoadFeed();
    }
  };

  const handleLoadMore = async () => {
    if (locationStatus === 'granted') {
      await loadMoreNearby();
    }
  };

  const handlePostPress = (postId: string) => {
    navigation.navigate('PostDetail' as never, { postId } as never);
  };

  const handleLike = async (postId: string) => {
    const post = nearbyFeed.posts.find(p => p.id === postId);
    if (!post) return;

    try {
      await likePost(postId, post.is_liked);
      // Optimistically update the post in the feed
      // The actual update will be handled by the hook
    } catch (error) {
      Alert.alert('Error', 'Failed to like post. Please try again.');
    }
  };

  const handleSave = async (postId: string) => {
    const post = nearbyFeed.posts.find(p => p.id === postId);
    if (!post) return;

    try {
      await savePost(postId, post.is_saved);
      // Optimistically update the post in the feed
      // The actual update will be handled by the hook
    } catch (error) {
      Alert.alert('Error', 'Failed to save post. Please try again.');
    }
  };

  const handleComment = (postId: string) => {
    navigation.navigate('Comments' as never, { postId } as never);
  };

  const handleShare = (postId: string) => {
    // TODO: Implement share functionality
    Alert.alert('Share', 'Share functionality coming soon!');
  };

  const handleAuthorPress = (userId: string) => {
    navigation.navigate('Profile' as never, { userId } as never);
  };

  const handleLocationPress = (latitude: number, longitude: number) => {
    // TODO: Open maps app or location detail
    Alert.alert('Location', `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
  };

  const handleRetryLocation = () => {
    checkLocationAndLoadFeed();
  };

  const renderLocationError = () => {
    if (locationStatus === 'denied') {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="location-outline" size={64} color={COLORS.textSecondary} />
          <Text style={styles.errorTitle}>Location Permission Required</Text>
          <Text style={styles.errorMessage}>
            To see nearby food posts, please allow location access in your device settings.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetryLocation}
            activeOpacity={0.7}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (locationStatus === 'unavailable') {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="location-outline" size={64} color={COLORS.textSecondary} />
          <Text style={styles.errorTitle}>Location Unavailable</Text>
          <Text style={styles.errorMessage}>
            Unable to get your current location. Please check your GPS settings and try again.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetryLocation}
            activeOpacity={0.7}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return null;
  };

  const renderLocationChecking = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>Checking location...</Text>
    </View>
  );

  if (locationStatus === 'checking') {
    return (
      <SafeAreaView style={styles.container}>
        {renderLocationChecking()}
      </SafeAreaView>
    );
  }

  if (locationStatus === 'denied' || locationStatus === 'unavailable') {
    return (
      <SafeAreaView style={styles.container}>
        {renderLocationError()}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Nearby</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('Search' as never)}
          style={styles.searchButton}
        >
          <Ionicons name="search-outline" size={24} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          {FILTER_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.filterTab,
                selectedFilter === option.key && styles.filterTabActive,
              ]}
              onPress={() => handleFilterChange(option.key)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={option.icon as any}
                size={20}
                color={selectedFilter === option.key ? COLORS.background : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.filterTabText,
                  selectedFilter === option.key && styles.filterTabTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Algorithm Info */}
      {nearbyFeed.algorithmInfo && (
        <View style={styles.algorithmInfo}>
          <Text style={styles.algorithmText}>
            {nearbyFeed.algorithmInfo.location_filtered} posts nearby
            {nearbyFeed.algorithmInfo.engagement_boosted > 0 && 
              ` • ${nearbyFeed.algorithmInfo.engagement_boosted} trending`
            }
          </Text>
        </View>
      )}

      {/* Feed */}
      <PostList
        posts={nearbyFeed.posts}
        isLoading={nearbyFeed.isLoading}
        isRefreshing={nearbyFeed.isRefreshing}
        hasMore={nearbyFeed.hasMore}
        error={nearbyFeed.error}
        onRefresh={handleRefresh}
        onLoadMore={handleLoadMore}
        onPostPress={handlePostPress}
        onLike={handleLike}
        onComment={handleComment}
        onSave={handleSave}
        onShare={handleShare}
        onAuthorPress={handleAuthorPress}
        onLocationPress={handleLocationPress}
        onRetry={() => clearError('nearby')}
        emptyTitle="No Nearby Posts"
        emptyMessage="No food posts found in your area. Be the first to share something delicious!"
        emptyIcon="location-outline"
        style={styles.feedList}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
  },
  searchButton: {
    padding: SPACING.xs,
  },
  filterContainer: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterScrollContent: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
  },
  filterTabText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.textSecondary,
    marginLeft: SPACING.xs,
  },
  filterTabTextActive: {
    color: COLORS.background,
  },
  algorithmInfo: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.surface,
  },
  algorithmText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  feedList: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  errorTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  errorMessage: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.background,
  },
});