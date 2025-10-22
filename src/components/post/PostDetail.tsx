import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FoodPost, Comment } from '../../types';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { ImagePreview } from '../media';
import { useFoodPostImage } from '../../hooks/useFoodPostImage';
import { useAuth } from '../../hooks/useAuth';

const { width: screenWidth } = Dimensions.get('window');

interface PostDetailProps {
  post: FoodPost;
  comments?: Comment[];
  onLike?: (postId: string) => void;
  onSave?: (postId: string) => void;
  onShare?: (postId: string) => void;
  onAuthorPress?: (userId: string) => void;
  onLocationPress?: (latitude: number, longitude: number) => void;
  onCommentAuthorPress?: (userId: string) => void;
  showFullImage?: boolean;
  style?: any;
}

export const PostDetail: React.FC<PostDetailProps> = ({
  post,
  comments = [],
  onLike,
  onSave,
  onShare,
  onAuthorPress,
  onLocationPress,
  onCommentAuthorPress,
  showFullImage = true,
  style,
}) => {
  const { user } = useAuth();
  const [isLiking, setIsLiking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { foodPostUrl } = useFoodPostImage(
    post.cloudinary_url || post.image_url,
    {
      width: screenWidth,
      height: showFullImage ? undefined : screenWidth * 0.75,
      cloudinaryPublicId: post.cloudinary_public_id,
    }
  );

  const handleLike = async () => {
    if (!onLike || isLiking) return;
    
    setIsLiking(true);
    try {
      await onLike(post.id);
    } catch (error) {
      Alert.alert('Error', 'Failed to like post. Please try again.');
    } finally {
      setIsLiking(false);
    }
  };

  const handleSave = async () => {
    if (!onSave || isSaving) return;
    
    setIsSaving(true);
    try {
      await onSave(post.id);
    } catch (error) {
      Alert.alert('Error', 'Failed to save post. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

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

  const formatCount = (count: number): string => {
    if (count < 1000) {
      return count.toString();
    } else if (count < 1000000) {
      return `${(count / 1000).toFixed(1)}K`;
    } else {
      return `${(count / 1000000).toFixed(1)}M`;
    }
  };

  return (
    <ScrollView style={[styles.container, style]} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.authorInfo}
          onPress={() => onAuthorPress?.(post.author.id)}
          activeOpacity={0.7}
        >
          <View style={styles.avatar}>
            {post.author.avatar_url ? (
              <ImagePreview
                imageUrl={post.author.avatar_url}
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
          
          <View style={styles.authorDetails}>
            <Text style={styles.authorName}>{post.author.display_name}</Text>
            <View style={styles.postMeta}>
              <Text style={styles.username}>@{post.author.username}</Text>
              {post.author.user_type === 'vendor' && (
                <View style={styles.vendorBadge}>
                  <Ionicons name="storefront" size={14} color={COLORS.primary} />
                  <Text style={styles.vendorText}>Vendor</Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>

        <Text style={styles.timeAgo}>{formatTimeAgo(post.created_at)}</Text>
      </View>

      {/* Location */}
      {post.location_tag && (
        <TouchableOpacity
          style={styles.locationContainer}
          onPress={() => onLocationPress?.(post.location_tag!.latitude, post.location_tag!.longitude)}
          activeOpacity={0.7}
        >
          <Ionicons name="location" size={20} color={COLORS.primary} />
          <View style={styles.locationText}>
            {post.location_tag.venue_name && (
              <Text style={styles.venueName}>{post.location_tag.venue_name}</Text>
            )}
            {post.location_tag.address && (
              <Text style={styles.locationAddress}>{post.location_tag.address}</Text>
            )}
            {!post.location_tag.venue_name && !post.location_tag.address && (
              <Text style={styles.locationCoords}>
                {post.location_tag.latitude.toFixed(4)}, {post.location_tag.longitude.toFixed(4)}
              </Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
        </TouchableOpacity>
      )}

      {/* Image */}
      <View style={styles.imageContainer}>
        <ImagePreview
          imageUrl={foodPostUrl}
          style={styles.postImage}
          aspectRatio={showFullImage ? undefined : 4 / 3}
          borderRadius={0}
        />
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <View style={styles.leftActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleLike}
            disabled={isLiking}
            activeOpacity={0.7}
          >
            <Ionicons
              name={post.is_liked ? 'heart' : 'heart-outline'}
              size={28}
              color={post.is_liked ? COLORS.error : COLORS.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onShare?.(post.id)}
            activeOpacity={0.7}
          >
            <Ionicons name="share-outline" size={28} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.7}
        >
          <Ionicons
            name={post.is_saved ? 'bookmark' : 'bookmark-outline'}
            size={28}
            color={post.is_saved ? COLORS.primary : COLORS.text}
          />
        </TouchableOpacity>
      </View>

      {/* Like count */}
      {post.like_count > 0 && (
        <View style={styles.likeCount}>
          <Text style={styles.likeCountText}>
            {formatCount(post.like_count)} {post.like_count === 1 ? 'like' : 'likes'}
          </Text>
        </View>
      )}

      {/* Caption */}
      {post.caption && (
        <View style={styles.captionContainer}>
          <Text style={styles.caption}>
            <Text style={styles.captionAuthor}>{post.author.display_name}</Text>
            {' '}
            {post.caption}
          </Text>
        </View>
      )}

      {/* Comments */}
      {comments.length > 0 && (
        <View style={styles.commentsContainer}>
          <Text style={styles.commentsTitle}>
            Comments ({formatCount(comments.length)})
          </Text>
          
          {comments.map((comment) => (
            <View key={comment.id} style={styles.comment}>
              <TouchableOpacity
                onPress={() => onCommentAuthorPress?.(comment.author.id)}
                activeOpacity={0.7}
              >
                <View style={styles.commentAvatar}>
                  {comment.author.avatar_url ? (
                    <ImagePreview
                      imageUrl={comment.author.avatar_url}
                      style={styles.commentAvatarImage}
                      aspectRatio={1}
                      borderRadius={16}
                    />
                  ) : (
                    <View style={styles.commentAvatarPlaceholder}>
                      <Ionicons name="person" size={16} color={COLORS.textSecondary} />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
              
              <View style={styles.commentContent}>
                <Text style={styles.commentText}>
                  <Text style={styles.commentAuthor}>{comment.author.display_name}</Text>
                  {' '}
                  {comment.content}
                </Text>
                <Text style={styles.commentTime}>
                  {formatTimeAgo(comment.created_at)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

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
    paddingVertical: SPACING.md,
  },
  authorInfo: {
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
  authorDetails: {
    flex: 1,
  },
  authorName: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  username: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
  },
  vendorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: SPACING.sm,
  },
  vendorText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.primary,
    marginLeft: 2,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  timeAgo: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: 8,
    padding: SPACING.sm,
  },
  locationText: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  venueName: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  locationAddress: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  locationCoords: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
  },
  imageContainer: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  postImage: {
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    marginRight: SPACING.lg,
  },
  likeCount: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  likeCountText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  captionContainer: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
  },
  caption: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    lineHeight: 22,
  },
  captionAuthor: {
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
  },
  commentsContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  commentsTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  comment: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    marginRight: SPACING.sm,
  },
  commentAvatarImage: {
    width: 32,
    height: 32,
  },
  commentAvatarPlaceholder: {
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
  commentText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    lineHeight: 20,
  },
  commentAuthor: {
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
  },
  commentTime: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});

export default PostDetail;