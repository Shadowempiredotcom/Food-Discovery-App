import React, { useState, useRef, useEffect } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';

interface LikeButtonProps {
  isLiked: boolean;
  likeCount: number;
  onPress: () => void;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
  showCount?: boolean;
  style?: any;
}

export const LikeButton: React.FC<LikeButtonProps> = ({
  isLiked,
  likeCount,
  onPress,
  disabled = false,
  size = 'medium',
  showCount = true,
  style,
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const heartAnim = useRef(new Animated.Value(0)).current;

  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return { iconSize: 20, fontSize: TYPOGRAPHY.fontSizes.sm };
      case 'large':
        return { iconSize: 32, fontSize: TYPOGRAPHY.fontSizes.lg };
      default:
        return { iconSize: 24, fontSize: TYPOGRAPHY.fontSizes.md };
    }
  };

  const { iconSize, fontSize } = getSizeConfig();

  useEffect(() => {
    if (isLiked && !isAnimating) {
      // Animate when liked
      setIsAnimating(true);
      
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1.3,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(heartAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsAnimating(false);
      });
    } else if (!isLiked) {
      // Reset animation when unliked
      heartAnim.setValue(0);
      scaleAnim.setValue(1);
    }
  }, [isLiked, scaleAnim, heartAnim, isAnimating]);

  const handlePress = () => {
    if (disabled || isAnimating) return;
    onPress();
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
      disabled={disabled || isAnimating}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Animated.View
          style={[
            styles.heartContainer,
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Ionicons
            name={isLiked ? 'heart' : 'heart-outline'}
            size={iconSize}
            color={isLiked ? COLORS.error : COLORS.text}
          />
          
          {/* Animated heart particles */}
          {isLiked && (
            <Animated.View
              style={[
                styles.heartParticles,
                {
                  opacity: heartAnim,
                  transform: [
                    {
                      scale: heartAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 1.5],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Ionicons
                name="heart"
                size={iconSize * 0.6}
                color={COLORS.error}
                style={styles.particle1}
              />
              <Ionicons
                name="heart"
                size={iconSize * 0.4}
                color={COLORS.error}
                style={styles.particle2}
              />
              <Ionicons
                name="heart"
                size={iconSize * 0.5}
                color={COLORS.error}
                style={styles.particle3}
              />
            </Animated.View>
          )}
        </Animated.View>
      </View>

      {showCount && likeCount > 0 && (
        <Text
          style={[
            styles.count,
            { fontSize },
            isLiked && styles.countLiked,
          ]}
        >
          {formatCount(likeCount)}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    position: 'relative',
  },
  heartContainer: {
    position: 'relative',
  },
  heartParticles: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle1: {
    position: 'absolute',
    top: -8,
    left: -6,
  },
  particle2: {
    position: 'absolute',
    top: -4,
    right: -8,
  },
  particle3: {
    position: 'absolute',
    bottom: -6,
    left: 2,
  },
  count: {
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    marginLeft: SPACING.xs,
  },
  countLiked: {
    color: COLORS.error,
  },
});

export default LikeButton;