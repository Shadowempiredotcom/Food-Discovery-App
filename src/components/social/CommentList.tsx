import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CommentWithAuthor } from '../../services/socialService';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { ImagePreview } from '../media';
import { useAuth } from '../../hooks/useAuth';

interface CommentListProps {
  comments: CommentWithAuthor[];
  isLoading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onAuthorPress?: (userId: string) => void;
  onEditComment?: (commentId: string, content: string) => void;
  onDeleteComment?: (commentId: string) => void;
  emptyMessage?: string;
  style?: any;
}

export const CommentList: React.FC<CommentListProps> = ({
  comments,
  isLoading = false,
  hasMore = false,
  onLoadMore,
  onAuthorPress,
  onEditComment,
  onDeleteComment,
  emptyMessage = 'No comments yet. Be the first to comment!',
  style,
}) => {
  const { user } = useAuth();

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours}h ago`;
    } else if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const handleCommentLongPress = (comment: CommentWithAuthor) => {
    if (!user || user.id !== comment.user_id) {
      return; // Only allow actions on own comments
    }

    Alert.alert(
      'Comment Options',
      'What would you like to do with this comment?',
      [
        {
          text: 'Edit',
          onPress: () => onEditComment?.(comment.id, comment.content),
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Delete Comment',
              'Are you sure you want to delete this comment?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => onDeleteComment?.(comment.id),
                },
              ]
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const renderComment = ({ item: comment }: { item: CommentWithAuthor }) => (
    <TouchableOpacity
      style={styles.commentContainer}
      onPress={() => onAuthorPress?.(comment.author.id)}
      onLongPress={() => handleCommentLongPress(comment)}
      activeOpacity={0.7}
    >
      <View style={styles.avatar}>
        {comment.author.avatar_url ? (
          <ImagePreview
            imageUrl={comment.author.avatar_url}
            style={styles.avatarImage}
            aspectRatio={1}
            borderRadius={16}
          />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={16} color={COLORS.textSecondary} />
          </View>
        )}
      </View>

      <View style={styles.commentContent}>
        <View style={styles.commentBubble}>
          <Text style={styles.commentText}>
            <Text style={styles.authorName}>{comment.author.display_name}</Text>
            {comment.author.user_type === 'vendor' && (
              <Ionicons name="storefront" size={12} color={COLORS.primary} />
            )}
            {' '}
            {comment.content}
          </Text>
        </View>

        <View style={styles.commentMeta}>
          <Text style={styles.timeAgo}>{formatTimeAgo(comment.created_at)}</Text>
          {user?.id === comment.user_id && (
            <Text style={styles.ownCommentIndicator}>• Your comment</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (!hasMore && !isLoading) {
      return null;
    }

    if (isLoading && comments.length > 0) {
      return (
        <View style={styles.loadingFooter}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading more comments...</Text>
        </View>
      );
    }

    return null;
  };

  const renderEmpty = () => {
    if (isLoading && comments.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading comments...</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="chatbubble-outline" size={48} color={COLORS.textSecondary} />
        <Text style={styles.emptyText}>{emptyMessage}</Text>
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
      data={comments}
      renderItem={renderComment}
      keyExtractor={(item) => item.id}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.5}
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
  commentContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  avatar: {
    width: 32,
    height: 32,
    marginRight: SPACING.sm,
  },
  avatarImage: {
    width: 32,
    height: 32,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentContent: {
    flex: 1,
  },
  commentBubble: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  commentText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    lineHeight: 20,
  },
  authorName: {
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginLeft: SPACING.sm,
  },
  timeAgo: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
  },
  ownCommentIndicator: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.primary,
    marginLeft: 4,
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
  emptyText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.md,
    lineHeight: 22,
  },
});

export default CommentList;