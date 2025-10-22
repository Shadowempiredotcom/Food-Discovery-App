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
import { PostCard } from './PostCard';

const { width: screenWidth } = Dimensions.get('window');

interface SavedPostCardProps {
  post: FoodPost & { isDeleted?: boolean; isSelected?: boolean };
  onPress?: (postId: string) => void;
  onLongPress?: (postId: string) => void;
  onRemove?: (postId: string) => void;
  selectionMode?: boolean;
  showActions?: boolean;
  style?: any;
}

export const SavedPostCard: React.FC<SavedPostCardProps> = ({
  post,
  onPress,
  onLongPress,
  onRemove,
  selectionMode = false,
  showActions = true,
  style,
}) => {
  const handlePress = () => {
    onPress?.(post.id);
  };

  const handleLongPress = () => {
    onLongPress?.(post.id);
  };

  const handleRemove = () => {
    onRemove?.(post.id);
  };

  // Handle deleted posts
  if (post.isDeleted) {
    return (
      <View style={[styles.container, style]}>
        <TouchableOpacity
          style={[
            styles.deletedPostContainer,
            selectionMode && post.isSelected && styles.selectedContainer,
          ]}
          onPress={handlePress}
          onLongPress={handleLongPress}
          activeOpacity={0.7}
        >
          {/* Selection indicator */}
          {selectionMode && (
            <View style={styles.selectionIndicator}>
              <Ionicons
                name={post.isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={post.isSelected ? COLORS.primary : COLORS.textSecondary}
              />
            </View>
          )}

          <View style={styles.deletedContent}>
            <Ionicons name="alert-circle-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.deletedTitle}>Post No Longer Available</Text>
            <Text style={styles.deletedMessage}>
              This post has been deleted by its author, but you can still remove it from your saved collection.
            </Text>
            
            <TouchableOpacity
              style={styles.removeButton}
              onPress={handleRemove}
              activeOpacity={0.7}
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.error} />
              <Text style={styles.removeButtonText}>Remove from Saved</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  // Regular post with selection overlay
  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[
          styles.postContainer,
          selectionMode && post.isSelected && styles.selectedContainer,
        ]}
        onPress={handlePress}
        onLongPress={handleLongPress}
        activeOpacity={selectionMode ? 0.8 : 1}
      >
        {/* Selection indicator */}
        {selectionMode && (
          <View style={styles.selectionIndicator}>
            <Ionicons
              name={post.isSelected ? 'checkmark-circle' : 'ellipse-outline'}
              size={24}
              color={post.isSelected ? COLORS.primary : COLORS.textSecondary}
            />
          </View>
        )}

        {/* Selection overlay */}
        {selectionMode && post.isSelected && (
          <View style={styles.selectionOverlay} />
        )}

        <PostCard
          post={post}
          onSave={onRemove}
          showActions={showActions && !selectionMode}
          style={styles.innerPostCard}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.sm,
  },
  postContainer: {
    position: 'relative',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    overflow: 'hidden',
  },
  selectedContainer: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  selectionIndicator: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    zIndex: 10,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 2,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectionOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.primary + '20',
    zIndex: 5,
  },
  innerPostCard: {
    marginBottom: 0,
  },
  deletedPostContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    position: 'relative',
  },
  deletedContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 2,
    paddingHorizontal: SPACING.lg,
  },
  deletedTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  deletedMessage: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  removeButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.error,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    marginLeft: SPACING.xs,
  },
});

export default SavedPostCard;