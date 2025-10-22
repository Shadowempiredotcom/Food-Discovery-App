import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserProfile } from '../../types';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { ImagePreview } from '../media';
import { FollowButton } from './FollowButton';

interface UserListProps {
  users: UserProfile[];
  isLoading?: boolean;
  isRefreshing?: boolean;
  hasMore?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  onUserPress?: (userId: string) => void;
  onFollowPress?: (userId: string, isFollowing: boolean) => Promise<void>;
  getCurrentUserFollowStatus?: (userId: string) => boolean;
  showFollowButton?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  style?: any;
}

export const UserList: React.FC<UserListProps> = ({
  users,
  isLoading = false,
  isRefreshing = false,
  hasMore = false,
  error = null,
  onRefresh,
  onLoadMore,
  onUserPress,
  onFollowPress,
  getCurrentUserFollowStatus,
  showFollowButton = true,
  emptyTitle = 'No Users Found',
  emptyMessage = 'No users to display at the moment.',
  style,
}) => {
  const renderUser = ({ item: user }: { item: UserProfile }) => {
    const isFollowing = getCurrentUserFollowStatus ? getCurrentUserFollowStatus(user.id) : false;

    return (
      <TouchableOpacity
        style={styles.userContainer}
        onPress={() => onUserPress?.(user.id)}
        activeOpacity={0.7}
      >
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            {user.avatar_url ? (
              <ImagePreview
                imageUrl={user.avatar_url}
                style={styles.avatarImage}
                aspectRatio={1}
                borderRadius={24}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={24} color={COLORS.textSecondary} />
              </View>
            )}
          </View>

          <View style={styles.userDetails}>
            <View style={styles.nameContainer}>
              <Text style={styles.displayName}>{user.display_name}</Text>
              {user.user_type === 'vendor' && (
                <View style={styles.vendorBadge}>
                  <Ionicons name="storefront" size={14} color={COLORS.primary} />
                </View>
              )}
            </View>
            
            <Text style={styles.username}>@{user.username}</Text>
            
            {(user.follower_count > 0 || user.following_count > 0) && (
              <View style={styles.statsContainer}>
                {user.follower_count > 0 && (
                  <Text style={styles.stat}>
                    {user.follower_count} {user.follower_count === 1 ? 'follower' : 'followers'}
                  </Text>
                )}
                {user.follower_count > 0 && user.following_count > 0 && (
                  <Text style={styles.statSeparator}>•</Text>
                )}
                {user.following_count > 0 && (
                  <Text style={styles.stat}>
                    {user.following_count} following
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        {showFollowButton && onFollowPress && (
          <FollowButton
            isFollowing={isFollowing}
            onPress={() => onFollowPress(user.id, isFollowing)}
            size="small"
          />
        )}
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (!hasMore && !isLoading) {
      return null;
    }

    if (isLoading && users.length > 0) {
      return (
        <View style={styles.loadingFooter}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading more users...</Text>
        </View>
      );
    }

    return null;
  };

  const renderEmpty = () => {
    if (isLoading && users.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading users...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.error} />
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorMessage}>{error}</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="people-outline" size={64} color={COLORS.textSecondary} />
        <Text style={styles.emptyTitle}>{emptyTitle}</Text>
        <Text style={styles.emptyMessage}>{emptyMessage}</Text>
      </View>
    );
  };

  const handleEndReached = () => {
    if (hasMore && !isLoading && onLoadMore) {
      onLoadMore();
    }
  };

  return (
    <FlatList
      style={[styles.container, style]}
      data={users}
      renderItem={renderUser}
      keyExtractor={(item) => item.id}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.5}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        ) : undefined
      }
      ListEmptyComponent={renderEmpty}
      ListFooterComponent={renderFooter}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews={true}
      maxToRenderPerBatch={10}
      windowSize={10}
      initialNumToRender={10}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  userContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    marginRight: SPACING.md,
  },
  avatarImage: {
    width: 48,
    height: 48,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDetails: {
    flex: 1,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  displayName: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  vendorBadge: {
    marginLeft: SPACING.xs,
  },
  username: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  stat: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
  },
  statSeparator: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    marginHorizontal: SPACING.xs,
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
  },
});

export default UserList;