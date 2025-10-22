import React, { useCallback } from 'react';
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FoodPost } from '../../types';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { PostCard } from './PostCard';
import { PostCardCompact } from './PostCardCompact';
import { SavedPostCard } from './SavedPostCard';

export type PostListLayout = 'feed' | 'grid' | 'compact';

interface PostListProps {
  posts: FoodPost[];
  layout?: PostListLayout;
  isLoading?: boolean;
  isRefreshing?: boolean;
  hasMore?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  onPostPress?: (postId: string) => void;
  onLongPress?: (postId: string) => void;
  onLike?: (postId: string) => void;
  onComment?: (postId: string) => void;
  onSave?: (postId: string) => void;
  onShare?: (postId: string) => void;
  onAuthorPress?: (userId: string) => void;
  onLocationPress?: (latitude: number, longitude: number) => void;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyIcon?: string;
  style?: any;
  contentContainerStyle?: any;
  refreshControl?: React.ReactElement;
  selectionMode?: boolean;
  selectedPosts?: Set<string>;
  useSavedPostCard?: boolean;
}

export const PostList: React.FC<PostListProps> = ({
  posts,
  layout = 'feed',
  isLoading = false,
  isRefreshing = false,
  hasMore = false,
  error = null,
  onRefresh,
  onLoadMore,
  onPostPress,
  onLongPress,
  onLike,
  onComment,
  onSave,
  onShare,
  onAuthorPress,
  onLocationPress,
  onRetry,
  emptyTitle = 'No Posts Yet',
  emptyMessage = 'Be the first to share a delicious food photo!',
  emptyIcon = 'camera-outline',
  style,
  contentContainerStyle,
  refreshControl,
  selectionMode = false,
  selectedPosts,
  useSavedPostCard = false,
}) => {
  const renderPost = useCallback(({ item: post }: { item: FoodPost }) => {
    if (layout === 'grid' || layout === 'compact') {
      return (
        <PostCardCompact
          post={post}
          onPress={onPostPress}
          showAuthor={layout === 'compact'}
          showStats={true}
        />
      );
    }

    // Use SavedPostCard for saved posts screen with selection support
    if (useSavedPostCard) {
      return (
        <SavedPostCard
          post={{
            ...post,
            isSelected: selectedPosts?.has(post.id) || false,
          }}
          onPress={onPostPress}
          onLongPress={onLongPress}
          onRemove={onSave}
          selectionMode={selectionMode}
          showActions={!selectionMode}
        />
      );
    }

    return (
      <PostCard
        post={post}
        onLike={onLike}
        onComment={onComment}
        onSave={onSave}
        onShare={onShare}
        onAuthorPress={onAuthorPress}
        onLocationPress={onLocationPress}
        onImagePress={onPostPress}
      />
    );
  }, [layout, onPostPress, onLongPress, onLike, onComment, onSave, onShare, onAuthorPress, onLocationPress, useSavedPostCard, selectionMode, selectedPosts]);

  const renderFooter = useCallback(() => {
    if (!hasMore && !isLoading) {
      return null;
    }

    if (isLoading && posts.length > 0) {
      return (
        <View style={styles.loadingFooter}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading more posts...</Text>
        </View>
      );
    }

    return null;
  }, [hasMore, isLoading, posts.length]);

  const renderEmpty = useCallback(() => {
    if (isLoading && posts.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading posts...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.error} />
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          {onRetry && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={onRetry}
              activeOpacity={0.7}
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Ionicons name={emptyIcon as any} size={64} color={COLORS.textSecondary} />
        <Text style={styles.emptyTitle}>{emptyTitle}</Text>
        <Text style={styles.emptyMessage}>{emptyMessage}</Text>
      </View>
    );
  }, [isLoading, posts.length, error, onRetry, emptyTitle, emptyMessage, emptyIcon]);

  const handleEndReached = useCallback(() => {
    if (hasMore && !isLoading && onLoadMore) {
      onLoadMore();
    }
  }, [hasMore, isLoading, onLoadMore]);

  const getNumColumns = () => {
    return layout === 'grid' ? 2 : 1;
  };

  const getItemLayout = layout === 'grid' 
    ? undefined 
    : (_: any, index: number) => ({
        length: 400, // Approximate height of a post card
        offset: 400 * index,
        index,
      });

  return (
    <FlatList
      style={[styles.container, style]}
      contentContainerStyle={[
        styles.contentContainer,
        layout === 'grid' && styles.gridContainer,
        contentContainerStyle,
      ]}
      data={posts}
      renderItem={renderPost}
      keyExtractor={(item) => item.id}
      numColumns={getNumColumns()}
      key={layout} // Force re-render when layout changes
      getItemLayout={getItemLayout}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.5}
      refreshControl={
        refreshControl || (onRefresh ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        ) : undefined)
      }
      ListEmptyComponent={renderEmpty}
      ListFooterComponent={renderFooter}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews={true}
      maxToRenderPerBatch={10}
      windowSize={10}
      initialNumToRender={5}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentContainer: {
    flexGrow: 1,
  },
  gridContainer: {
    paddingHorizontal: SPACING.md,
    justifyContent: 'space-between',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingFooter: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptyMessage: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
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
    color: COLORS.error,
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

export default PostList;