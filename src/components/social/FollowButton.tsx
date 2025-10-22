import React, { useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';

interface FollowButtonProps {
  isFollowing: boolean;
  onPress: () => Promise<void>;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
  variant?: 'filled' | 'outlined';
  style?: any;
}

export const FollowButton: React.FC<FollowButtonProps> = ({
  isFollowing,
  onPress,
  disabled = false,
  size = 'medium',
  variant = 'filled',
  style,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return {
          paddingHorizontal: SPACING.sm,
          paddingVertical: SPACING.xs,
          fontSize: TYPOGRAPHY.fontSizes.sm,
          iconSize: 16,
        };
      case 'large':
        return {
          paddingHorizontal: SPACING.lg,
          paddingVertical: SPACING.md,
          fontSize: TYPOGRAPHY.fontSizes.lg,
          iconSize: 24,
        };
      default:
        return {
          paddingHorizontal: SPACING.md,
          paddingVertical: SPACING.sm,
          fontSize: TYPOGRAPHY.fontSizes.md,
          iconSize: 20,
        };
    }
  };

  const { paddingHorizontal, paddingVertical, fontSize, iconSize } = getSizeConfig();

  const getButtonStyle = () => {
    const baseStyle = {
      paddingHorizontal,
      paddingVertical,
    };

    if (variant === 'outlined') {
      return {
        ...baseStyle,
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: isFollowing ? COLORS.textSecondary : COLORS.primary,
      };
    }

    return {
      ...baseStyle,
      backgroundColor: isFollowing ? COLORS.surface : COLORS.primary,
      borderWidth: 1,
      borderColor: isFollowing ? COLORS.border : COLORS.primary,
    };
  };

  const getTextStyle = () => {
    if (variant === 'outlined') {
      return {
        color: isFollowing ? COLORS.textSecondary : COLORS.primary,
        fontSize,
        fontWeight: TYPOGRAPHY.fontWeights.semibold,
      };
    }

    return {
      color: isFollowing ? COLORS.text : COLORS.background,
      fontSize,
      fontWeight: TYPOGRAPHY.fontWeights.semibold,
    };
  };

  const getIconColor = () => {
    if (variant === 'outlined') {
      return isFollowing ? COLORS.textSecondary : COLORS.primary;
    }
    return isFollowing ? COLORS.text : COLORS.background;
  };

  const handlePress = async () => {
    if (disabled || isLoading) return;

    setIsLoading(true);
    try {
      await onPress();
    } catch (error) {
      console.error('Error toggling follow:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getButtonText = () => {
    if (isLoading) {
      return isFollowing ? 'Unfollowing...' : 'Following...';
    }
    return isFollowing ? 'Following' : 'Follow';
  };

  const getIconName = () => {
    if (isFollowing) {
      return 'person-remove-outline';
    }
    return 'person-add-outline';
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        getButtonStyle(),
        disabled && styles.buttonDisabled,
        style,
      ]}
      onPress={handlePress}
      disabled={disabled || isLoading}
      activeOpacity={0.7}
    >
      {isLoading ? (
        <ActivityIndicator
          size="small"
          color={getIconColor()}
          style={styles.loader}
        />
      ) : (
        <Ionicons
          name={getIconName() as any}
          size={iconSize}
          color={getIconColor()}
          style={styles.icon}
        />
      )}
      
      <Text style={[styles.text, getTextStyle()]}>
        {getButtonText()}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    minWidth: 80,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  icon: {
    marginRight: SPACING.xs,
  },
  loader: {
    marginRight: SPACING.xs,
  },
  text: {
    textAlign: 'center',
  },
});

export default FollowButton;