import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FoodPost } from '../../types';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { ImagePreview } from '../media';
import { useFoodPostImage } from '../../hooks/useFoodPostImage';
import { useAuth } from '../../hooks/useAuth';

const { width: screenWidth } = Dimensions.get('window');
const POST_IMAGE_WIDTH = screenWidth - (SPACING.md * 2);

interface PostCardProps {
  post: FoodPost;
  onLike?: (postId: string) => void;
  onComment?: (postId: string) => void;
  onSave?: (postId: string) => void;
  onShare?: (postId: string) => void;
  onAuthorPress?: (userId: string) => void;
  onLocationPress?: (latitude: number, longitude: number) => void;
  onImagePress?: (postId: string) => void;
  showActions?: boolean;
  style?: any;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  onLike,
  onComment,
  onSave,
  onShare,
  onAuthorPress,
  onLocationPress,
  onImagePress,
  showActions = true,
  style,
}) => {
  const { user } = useAuth();
  const [isLiking, setIsLiking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { foodPostUrl, thumbnailUrl } = useFoodPostImage(
    post.cloudinary_url || post.image_url,
    {
      width: POST_IMAGE_WIDTH,
      height: POST_IMAGE_WIDTH * 0.75, // 4:3 aspect ratio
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

  const handleAuthorPress = () => {
    if (onAuthorPress) {
      onAuthorPress(post.author.id);
    }
  };

  const handleLocationPress = () => {
    if (onLocationPress && post.location_tag) {
      onLocationPress(post.location_tag.latitude, post.location_tag.longitude);
    }
  };

  const handleImagePress = () => {
    if (onImagePress) {
      onImagePress(post.id);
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
    <View style={[styles.container, style]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.authorInfo}
          onPress={handleAuthorPress}
          activeOpacity={0.7}
        >
          <View style={styles.avatar}>
            {post.author.avatar_url ? (
              <ImagePreview
                imageUrl={post.author.avatar_url}
                style={styles.avatarImage}
                aspectRatio={1}
                borderRadius={20}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={20} color={COLORS.textSecondary} />
              </View>
            )}
          </View>
          
          <View style={styles.authorDetails}>
            <Text style={styles.authorName}>{post.author.display_name}</Text>
            <View style={styles.postMeta}>
              <Text style={styles.username}>@{post.author.username}</Text>
              {post.author.user_type === 'vendor' && (
                <View style={styles.vendorBadge}>
                  <Ionicons name="storefront" size={12} color={COLORS.primary} />
                </View>
              )}
              <Text style={styles.separator}>•</Text>
              <Text style={styles.timeAgo}>{formatTimeAgo(post.created_at)}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Location */}
        {post.location_tag && (
          <TouchableOpacity
            style={styles.locationButton}
            onPress={handleLocationPress}
            activeOpacity={0.7}
          >
            <Ionicons name="location" size={16} color={COLORS.primary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {post.location_tag.venue_name || post.location_tag.address || 'Location'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Image */}
      <TouchableOpacity
        style={styles.imageContainer}
        onPress={handleImagePress}
        activeOpacity={0.95}
      >
        <ImagePreview
          imageUrl={foodPostUrl}
          style={styles.postImage}
          aspectRatio={4 / 3}
          borderRadius={0}
        />
      </TouchableOpacity>

      {/* Actions */}
      {showActions && (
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
                size={24}
                color={post.is_liked ? COLORS.error : COLORS.text}
              />
              {post.like_count > 0 && (
                <Text style={styles.actionCount}>
                  {formatCount(post.like_count)}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => onComment?.(post.id)}
              activeOpacity={0.7}
            >
              <Ionicons name="chatbubble-outline" size={24} color={COLORS.text} />
              {post.comment_count > 0 && (
                <Text style={styles.actionCount}>
                  {formatCount(post.comment_count)}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => onShare?.(post.id)}
              activeOpacity={0.7}
            >
              <Ionicons name="share-outline" size={24} color={COLORS.text} />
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
              size={24}
              color={post.is_saved ? COLORS.primary : COLORS.text}
            />
          </TouchableOpacity>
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

      {/* View Comments Link */}
      {post.comment_count > 0 && (
        <TouchableOpacity
          style={styles.viewCommentsButton}
          onPress={() => onComment?.(post.id)}
          activeOpacity={0.7}
        >
          <Text style={styles.viewCommentsText}>
            View all {formatCount(post.comment_count)} comments
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    marginBottom: SPACING.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    marginRight: SPACING.sm,
  },
  avatarImage: {
    width: 40,
    height: 40,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorDetails: {
    flex: 1,
  },
  authorName: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  username: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
  },
  vendorBadge: {
    marginLeft: SPACING.xs,
  },
  separator: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginHorizontal: SPACING.xs,
  },
  timeAgo: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
    maxWidth: 120,
  },
  locationText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.primary,
    marginLeft: 4,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  imageContainer: {
    width: '100%',
  },
  postImage: {
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  actionCount: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.text,
    marginLeft: SPACING.xs,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  captionContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  caption: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    lineHeight: 20,
  },
  captionAuthor: {
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
  },
  viewCommentsButton: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  viewCommentsText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
  },
});

export default PostCard;