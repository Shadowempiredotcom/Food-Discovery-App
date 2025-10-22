import React, { useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS } from '../../constants';
import { PostList } from '../../components/post';
import { FeedTabNavigator } from '../../components/feed/FeedTabNavigator';
import { useFeedNavigation, FeedType } from '../../hooks/useFeedNavigation';
import { useFeedStateManager } from '../../hooks/useFeedStateManager';
import { useSocialInteractions } from '../../hooks/useSocialInteractions';
import { useAuth } from '../../hooks/useAuth';
import { FeedErrorHandler } from '../../utils/feedErrorHandler';

export default function FeedMainScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { state: navState } = useFeedNavigation();
  const { 
    nearbyPosts, 
    discoveryPosts, 
    trendingPosts,
    state: feedState,
    isNearbyLoading,
    isDiscoveryLoading,
    refreshCurrentFeed,
    loadMoreCurrentFeed,
    clearError,
  } = useFeedStateManager();
  const { likePost, savePost } = useSocialInteractions();

  // Load feeds when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (feedState.isOnline && !feedState.isRefreshing) {
        refreshCurrentFeed();
      }
    }, [feedState.isOnline, feedState.isRefreshing, refreshCurrentFeed])
  );

  const handleTabChange = useCallback((feedType: FeedType) => {
    // Tab change is handled by the navigation hook
    // This is just for any additional logic if needed
  }, []);

  const handleRefresh = useCallback(async () => {
    await refreshCurrentFeed();
  }, [refreshCurrentFeed]);

  const handleLoadMore = useCallback(async () => {
    await loadMoreCurrentFeed();
  }, [loadMoreCurrentFeed]);

  const handlePostPress = useCallback((postId: string) => {
    navigation.navigate('PostDetail' as never, { postId } as never);
  }, [navigation]);

  const handleLike = useCallback(async (postId: string) => {
    const currentPosts = navState.currentFeed === 'nearby' ? nearbyPosts : discoveryPosts;
    const post = currentPosts.find(p => p.id === postId);
    if (!post) return;

    try {
      await likePost(postId, post.is_liked);
    } catch (error) {
      FeedErrorHandler.showErrorAlert(
        error,
        () => handleLike(postId),
        clearError
      );
    }
  }, [navState.currentFeed, nearbyPosts, discoveryPosts, likePost, clearError]);

  const handleSave = useCallback(async (postId: string) => {
    const currentPosts = navState.currentFeed === 'nearby' ? nearbyPosts : discoveryPosts;
    const post = currentPosts.find(p => p.id === postId);
    if (!post) return;

    try {
      await savePost(postId, post.is_saved);
    } catch (error) {
      FeedErrorHandler.showErrorAlert(
        error,
        () => handleSave(postId),
        clearError
      );
    }
  }, [navState.currentFeed, nearbyPosts, discoveryPosts, savePost, clearError]);

  const handleComment = useCallback((postId: string) => {
    navigation.navigate('Comments' as never, { postId } as never);
  }, [navigation]);

  const handleShare = useCallback((postId: string) => {
    Alert.alert('Share', 'Share functionality coming soon!');
  }, []);

  const handleAuthorPress = useCallback((userId: string) => {
    navigation.navigate('Profile' as never, { userId } as never);
  }, [navigation]);

  const handleLocationPress = useCallback((latitude: number, longitude: number) => {
    Alert.alert('Location', `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
  }, []);

  const getCurrentPosts = () => {
    return navState.currentFeed === 'nearby' ? nearbyPosts : discoveryPosts;
  };

  const getCurrentLoading = () => {
    return navState.currentFeed === 'nearby' ? isNearbyLoading : isDiscoveryLoading;
  };

  const getEmptyMessage = () => {
    if (!feedState.isOnline) {
      return 'You are offline. Showing cached content.';
    }

    if (navState.currentFeed === 'nearby') {
      if (!navState.canAccessNearbyFeed) {
        return 'Location access is required to view nearby posts. Please enable location services.';
      }
      return 'No nearby posts found. Try expanding your search radius or check back later.';
    }

    return user 
      ? 'Your discovery feed is empty. Follow some users or check out trending content!'
      : 'Welcome to FoodLoop! Sign in to get personalized recommendations.';
  };

  const getEmptyTitle = () => {
    if (!feedState.isOnline) {
      return 'Offline Mode';
    }

    if (navState.currentFeed === 'nearby') {
      return navState.canAccessNearbyFeed ? 'No Nearby Posts' : 'Location Required';
    }

    return 'Welcome to Discovery';
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Enhanced Tab Navigator */}
      <FeedTabNavigator 
        onTabChange={handleTabChange}
        showOfflineIndicator={true}
      />

      {/* Main Feed Content */}
      <View style={styles.content}>
        <PostList
          posts={getCurrentPosts()}
          isLoading={getCurrentLoading()}
          isRefreshing={feedState.isRefreshing}
          hasMore={true} // This would come from the query state
          error={feedState.error}
          onRefresh={handleRefresh}
          onLoadMore={handleLoadMore}
          onPostPress={handlePostPress}
          onLike={handleLike}
          onComment={handleComment}
          onSave={handleSave}
          onShare={handleShare}
          onAuthorPress={handleAuthorPress}
          onLocationPress={handleLocationPress}
          onRetry={() => clearError()}
          emptyTitle={getEmptyTitle()}
          emptyMessage={getEmptyMessage()}
          emptyIcon={navState.currentFeed === 'nearby' ? 'location-outline' : 'compass-outline'}
          refreshControl={
            <RefreshControl
              refreshing={feedState.isRefreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
});