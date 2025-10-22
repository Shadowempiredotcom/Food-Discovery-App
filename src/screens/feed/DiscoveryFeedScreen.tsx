import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { PostList } from '../../components/post';
import { useFeedService } from '../../hooks/useFeedService';
import { useSocialInteractions } from '../../hooks/useSocialInteractions';
import { useAuth } from '../../hooks/useAuth';
import { useCurrentLocation } from '../../hooks/useLocationService';

type FeedFilter = 'all' | 'vendors' | 'foodies' | 'trending';

const FILTER_OPTIONS: { key: FeedFilter; label: string; icon: string; description: string }[] = [
  { key: 'all', label: 'For You', icon: 'heart-outline', description: 'Personalized & diverse' },
  { key: 'trending', label: 'Trending', icon: 'trending-up-outline', description: 'Popular globally' },
  { key: 'vendors', label: 'Restaurants', icon: 'storefront-outline', description: 'Professional food' },
  { key: 'foodies', label: 'Community', icon: 'people-outline', description: 'Food enthusiasts' },
];

const { width: screenWidth } = Dimensions.get('window');

export default function DiscoveryFeedScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { location: lastKnownLocation } = useCurrentLocation();
  const { discoveryFeed, trendingPosts, loadDiscoveryFeed, loadMoreDiscovery, refreshDiscoveryFeed, loadTrendingPosts, clearError } = useFeedService();
  const { likePost, savePost } = useSocialInteractions();

  const [selectedFilter, setSelectedFilter] = useState<FeedFilter>('all');
  const [showTrendingSection, setShowTrendingSection] = useState(true);
  const [showAlgorithmInsights, setShowAlgorithmInsights] = useState(false);

  // Load feed on mount and when filter changes
  useFocusEffect(
    useCallback(() => {
      loadDiscoveryFeed(true, selectedFilter);
      if (selectedFilter === 'all' || selectedFilter === 'trending') {
        loadTrendingPosts();
      }
    }, [selectedFilter])
  );

  const handleFilterChange = (filter: FeedFilter) => {
    if (filter === selectedFilter) return;
    
    setSelectedFilter(filter);
    loadDiscoveryFeed(true, filter);
    
    if (filter === 'all' || filter === 'trending') {
      loadTrendingPosts();
    }
  };

  const handleRefresh = async () => {
    await Promise.all([
      refreshDiscoveryFeed(),
      (selectedFilter === 'all' || selectedFilter === 'trending') && loadTrendingPosts(),
    ].filter(Boolean));
  };

  const handleLoadMore = async () => {
    await loadMoreDiscovery();
  };

  const handlePostPress = (postId: string) => {
    navigation.navigate('PostDetail' as never, { postId } as never);
  };

  const handleLike = async (postId: string) => {
    const post = discoveryFeed.posts.find(p => p.id === postId);
    if (!post) return;

    try {
      await likePost(postId, post.is_liked);
    } catch (error) {
      Alert.alert('Error', 'Failed to like post. Please try again.');
    }
  };

  const handleSave = async (postId: string) => {
    const post = discoveryFeed.posts.find(p => p.id === postId);
    if (!post) return;

    try {
      await savePost(postId, post.is_saved);
    } catch (error) {
      Alert.alert('Error', 'Failed to save post. Please try again.');
    }
  };

  const handleComment = (postId: string) => {
    navigation.navigate('Comments' as never, { postId } as never);
  };

  const handleShare = (postId: string) => {
    Alert.alert('Share', 'Share functionality coming soon!');
  };

  const handleAuthorPress = (userId: string) => {
    navigation.navigate('Profile' as never, { userId } as never);
  };

  const handleLocationPress = (latitude: number, longitude: number) => {
    Alert.alert('Location', `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
  };

  const handleTrendingPostPress = (postId: string) => {
    navigation.navigate('PostDetail' as never, { postId } as never);
  };

  const renderTrendingSection = () => {
    if (!showTrendingSection || selectedFilter === 'trending' || trendingPosts.length === 0) {
      return null;
    }

    return (
      <View style={styles.trendingSection}>
        <View style={styles.trendingSectionHeader}>
          <View style={styles.trendingTitleContainer}>
            <Ionicons name="trending-up" size={20} color={COLORS.primary} />
            <Text style={styles.trendingSectionTitle}>Trending Globally</Text>
            <View style={styles.trendingBadge}>
              <Text style={styles.trendingBadgeText}>LIVE</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setShowTrendingSection(false)}
            style={styles.dismissButton}
          >
            <Ionicons name="close" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
        
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.trendingScrollContent}
        >
          {trendingPosts.slice(0, 5).map((post, index) => (
            <TouchableOpacity
              key={post.id}
              style={styles.trendingCard}
              onPress={() => handleTrendingPostPress(post.id)}
              activeOpacity={0.8}
            >
              <View style={styles.trendingImageContainer}>
                {post.image_url ? (
                  <Image source={{ uri: post.image_url }} style={styles.trendingImage} />
                ) : (
                  <Text style={styles.trendingImagePlaceholder}>📸</Text>
                )}
                <View style={styles.trendingRank}>
                  <Text style={styles.trendingRankText}>#{index + 1}</Text>
                </View>
              </View>
              <View style={styles.trendingCardContent}>
                <View style={styles.trendingAuthorRow}>
                  <Text style={styles.trendingAuthor} numberOfLines={1}>
                    {post.author.display_name}
                  </Text>
                  {post.author.user_type === 'vendor' && (
                    <Ionicons name="storefront" size={12} color={COLORS.primary} />
                  )}
                </View>
                <Text style={styles.trendingCaption} numberOfLines={2}>
                  {post.caption || 'Delicious food!'}
                </Text>
                <View style={styles.trendingStats}>
                  <View style={styles.trendingStat}>
                    <Ionicons name="heart" size={12} color={COLORS.error} />
                    <Text style={styles.trendingStatText}>{post.like_count}</Text>
                  </View>
                  {post.comment_count > 0 && (
                    <View style={styles.trendingStat}>
                      <Ionicons name="chatbubble" size={12} color={COLORS.textSecondary} />
                      <Text style={styles.trendingStatText}>{post.comment_count}</Text>
                    </View>
                  )}
                  {post.location_tag && (
                    <View style={styles.trendingStat}>
                      <Ionicons name="location" size={12} color={COLORS.primary} />
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderAlgorithmInsights = () => {
    if (!showAlgorithmInsights || !discoveryFeed.algorithmInfo) {
      return null;
    }

    const { algorithmInfo } = discoveryFeed;
    
    return (
      <View style={styles.algorithmInsights}>
        <View style={styles.algorithmHeader}>
          <View style={styles.algorithmTitleContainer}>
            <Ionicons name="analytics" size={16} color={COLORS.primary} />
            <Text style={styles.algorithmTitle}>Feed Insights</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAlgorithmInsights(false)}
            style={styles.algorithmDismiss}
          >
            <Ionicons name="close" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.algorithmStats}>
          <View style={styles.algorithmStat}>
            <Text style={styles.algorithmStatNumber}>{algorithmInfo.total_candidates}</Text>
            <Text style={styles.algorithmStatLabel}>Posts Analyzed</Text>
          </View>
          <View style={styles.algorithmStat}>
            <Text style={styles.algorithmStatNumber}>
              {algorithmInfo.follow_boosted_posts || 0}
            </Text>
            <Text style={styles.algorithmStatLabel}>From Follows</Text>
          </View>
          <View style={styles.algorithmStat}>
            <Text style={styles.algorithmStatNumber}>
              {algorithmInfo.geographic_diversity_score 
                ? Math.round(algorithmInfo.geographic_diversity_score * 100) 
                : 0}%
            </Text>
            <Text style={styles.algorithmStatLabel}>Geographic Diversity</Text>
          </View>
        </View>
        
        <Text style={styles.algorithmDescription}>
          {selectedFilter === 'all' 
            ? `Personalized feed mixing ${Math.round((algorithmInfo.vendor_content_ratio || 0) * 100)}% restaurant content with community posts. Geographic diversity ensures you discover food from different locations${lastKnownLocation ? ' beyond your area' : ''}.`
            : selectedFilter === 'trending'
            ? 'Global trending algorithm surfaces the most engaging food content from the past 24 hours worldwide.'
            : `Filtered ${selectedFilter} content ranked by engagement, recency, and your personal preferences.`
          }
        </Text>
      </View>
    );
  };

  const getEmptyMessage = () => {
    switch (selectedFilter) {
      case 'trending':
        return 'No trending posts right now. Check back later for popular content!';
      case 'vendors':
        return 'No restaurant posts available. Follow some food businesses to see their content!';
      case 'foodies':
        return 'No community posts available. Follow some food lovers to see their discoveries!';
      default:
        return user 
          ? 'Your personalized feed is empty. Follow some users or check out trending content!'
          : 'Welcome to FoodLoop! Sign in to get personalized recommendations.';
    }
  };

  const getEmptyTitle = () => {
    switch (selectedFilter) {
      case 'trending':
        return 'No Trending Posts';
      case 'vendors':
        return 'No Restaurant Posts';
      case 'foodies':
        return 'No Community Posts';
      default:
        return 'Welcome to Discovery';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Discover</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Search' as never)}
            style={styles.headerButton}
          >
            <Ionicons name="search-outline" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications' as never)}
            style={styles.headerButton}
          >
            <Ionicons name="notifications-outline" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>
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
                size={18}
                color={selectedFilter === option.key ? COLORS.background : COLORS.textSecondary}
              />
              <View style={styles.filterTabTextContainer}>
                <Text
                  style={[
                    styles.filterTabText,
                    selectedFilter === option.key && styles.filterTabTextActive,
                  ]}
                >
                  {option.label}
                </Text>
                <Text
                  style={[
                    styles.filterTabDescription,
                    selectedFilter === option.key && styles.filterTabDescriptionActive,
                  ]}
                >
                  {option.description}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Algorithm Info */}
      {discoveryFeed.algorithmInfo && (
        <TouchableOpacity 
          style={styles.algorithmInfo}
          onPress={() => setShowAlgorithmInsights(!showAlgorithmInsights)}
          activeOpacity={0.7}
        >
          <View style={styles.algorithmInfoContent}>
            <Ionicons 
              name="analytics-outline" 
              size={14} 
              color={COLORS.primary} 
              style={styles.algorithmIcon}
            />
            <Text style={styles.algorithmText}>
              {discoveryFeed.algorithmInfo.total_candidates} posts analyzed
              {discoveryFeed.algorithmInfo.engagement_boosted > 0 && 
                ` • ${discoveryFeed.algorithmInfo.engagement_boosted} highly engaged`
              }
            </Text>
            <Ionicons 
              name={showAlgorithmInsights ? "chevron-up" : "chevron-down"} 
              size={14} 
              color={COLORS.textSecondary}
            />
          </View>
        </TouchableOpacity>
      )}

      <View style={styles.content}>
        {/* Algorithm Insights */}
        {renderAlgorithmInsights()}

        {/* Trending Section */}
        {renderTrendingSection()}

        {/* Main Feed */}
        <PostList
          posts={discoveryFeed.posts}
          isLoading={discoveryFeed.isLoading}
          isRefreshing={discoveryFeed.isRefreshing}
          hasMore={discoveryFeed.hasMore}
          error={discoveryFeed.error}
          onRefresh={handleRefresh}
          onLoadMore={handleLoadMore}
          onPostPress={handlePostPress}
          onLike={handleLike}
          onComment={handleComment}
          onSave={handleSave}
          onShare={handleShare}
          onAuthorPress={handleAuthorPress}
          onLocationPress={handleLocationPress}
          onRetry={() => clearError('discovery')}
          emptyTitle={getEmptyTitle()}
          emptyMessage={getEmptyMessage()}
          emptyIcon="compass-outline"
          style={styles.feedList}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: SPACING.xs,
    marginLeft: SPACING.sm,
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
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    minWidth: 120,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
  },
  filterTabTextContainer: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  filterTabText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  filterTabTextActive: {
    color: COLORS.background,
  },
  filterTabDescription: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  filterTabDescriptionActive: {
    color: COLORS.background + 'CC',
  },
  algorithmInfo: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  algorithmInfoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  algorithmIcon: {
    marginRight: SPACING.xs,
  },
  algorithmText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    flex: 1,
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  trendingSection: {
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  trendingSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  trendingTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendingSectionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginLeft: SPACING.xs,
  },
  trendingBadge: {
    backgroundColor: COLORS.error,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: SPACING.xs,
  },
  trendingBadgeText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.background,
  },
  dismissButton: {
    padding: SPACING.xs,
  },
  trendingScrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  trendingCard: {
    width: 140,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  trendingImageContainer: {
    height: 100,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  trendingImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  trendingImagePlaceholder: {
    fontSize: 32,
  },
  trendingRank: {
    position: 'absolute',
    top: SPACING.xs,
    left: SPACING.xs,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
  },
  trendingRankText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.background,
  },
  trendingCardContent: {
    padding: SPACING.sm,
  },
  trendingAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  trendingAuthor: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    flex: 1,
    marginRight: SPACING.xs,
  },
  trendingCaption: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginBottom: SPACING.xs,
  },
  trendingStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendingStat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  trendingStatText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    marginLeft: 2,
  },
  feedList: {
    flex: 1,
  },
  algorithmInsights: {
    backgroundColor: COLORS.surface,
    margin: SPACING.md,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  algorithmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  algorithmTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  algorithmTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginLeft: SPACING.xs,
  },
  algorithmDismiss: {
    padding: SPACING.xs,
  },
  algorithmStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.sm,
  },
  algorithmStat: {
    alignItems: 'center',
  },
  algorithmStatNumber: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.primary,
  },
  algorithmStatLabel: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  algorithmDescription: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    textAlign: 'center',
  },
});