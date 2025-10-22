import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FoodPost } from '../../types';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { ImagePreview } from '../media';
import { useFoodPostImage } from '../../hooks/useFoodPostImage';

const { width: screenWidth } = Dimensions.get('window');
const COMPACT_IMAGE_SIZE = (screenWidth - (SPACING.md * 3)) / 2; // 2 columns with spacing

interface PostCardCompactProps {
  post: FoodPost;
  onPress?: (postId: string) => void;
  showAuthor?: boolean;
  showStats?: boolean;
  style?: any;
}

export const PostCardCompact: React.FC<PostCardCompactProps> = ({
  post,
  onPress,
  showAuthor = true,
  showStats = true,
  style,
}) => {
  const { foodPostUrl } = useFoodPostImage(
    post.cloudinary_url || post.image_url,
    {
      width: COMPACT_IMAGE_SIZE,
      height: COMPACT_IMAGE_SIZE,
      cloudinaryPublicId: post.cloudinary_public_id,
    }
  );

  const handlePress = () => {
    if (onPress) {
      onPress(post.id);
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
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      {/* Image */}
      <View style={styles.imageContainer}>
        <ImagePreview
          imageUrl={foodPostUrl}
          style={styles.image}
          aspectRatio={1}
          borderRadius={8}
        />
        
        {/* Overlay with stats */}
        {showStats && (post.like_count > 0 || post.comment_count > 0) && (
          <View style={styles.overlay}>
            {post.like_count > 0 && (
              <View style={styles.stat}>
                <Ionicons name="heart" size={14} color={COLORS.background} />
                <Text style={styles.statText}>{formatCount(post.like_count)}</Text>
              </View>
            )}
            {post.comment_count > 0 && (
              <View style={styles.stat}>
                <Ionicons name="chatbubble" size={14} color={COLORS.background} />
                <Text style={styles.statText}>{formatCount(post.comment_count)}</Text>
              </View>
            )}
          </View>
        )}

        {/* Location indicator */}
        {post.location_tag && (
          <View style={styles.locationIndicator}>
            <Ionicons name="location" size={12} color={COLORS.background} />
          </View>
        )}
      </View>

      {/* Author info */}
      {showAuthor && (
        <View style={styles.authorContainer}>
          <Text style={styles.authorName} numberOfLines={1}>
            {post.author.display_name}
          </Text>
          {post.author.user_type === 'vendor' && (
            <Ionicons name="storefront" size={12} color={COLORS.primary} />
          )}
        </View>
      )}

      {/* Caption preview */}
      {post.caption && (
        <Text style={styles.caption} numberOfLines={2}>
          {post.caption}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: COMPACT_IMAGE_SIZE,
    marginBottom: SPACING.md,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: SPACING.xs,
  },
  image: {
    width: COMPACT_IMAGE_SIZE,
    height: COMPACT_IMAGE_SIZE,
  },
  overlay: {
    position: 'absolute',
    bottom: SPACING.xs,
    left: SPACING.xs,
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.background,
    marginLeft: 2,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  locationIndicator: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 4,
    borderRadius: 12,
  },
  authorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  authorName: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    flex: 1,
    marginRight: SPACING.xs,
  },
  caption: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
});

export default PostCardCompact;