import React, { useState } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  Alert,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants';

interface SaveButtonProps {
  isSaved: boolean;
  onSave: () => Promise<void>;
  size?: number;
  color?: string;
  savedColor?: string;
  disabled?: boolean;
  style?: ViewStyle;
  showFeedback?: boolean;
}

export const SaveButton: React.FC<SaveButtonProps> = ({
  isSaved,
  onSave,
  size = 24,
  color = COLORS.text,
  savedColor = COLORS.primary,
  disabled = false,
  style,
  showFeedback = true,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handlePress = async () => {
    if (disabled || isLoading) return;

    setIsLoading(true);
    
    try {
      await onSave();
      
      if (showFeedback) {
        // Show brief feedback
        const message = isSaved ? 'Removed from saved posts' : 'Added to saved posts';
        // You could use a toast library here instead of Alert
        // Toast.show(message, { duration: 1500 });
      }
    } catch (error) {
      if (showFeedback) {
        Alert.alert(
          'Error',
          isSaved 
            ? 'Failed to remove from saved posts. Please try again.'
            : 'Failed to save post. Please try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, style]}
      onPress={handlePress}
      disabled={disabled || isLoading}
      activeOpacity={0.7}
    >
      <Ionicons
        name={isSaved ? 'bookmark' : 'bookmark-outline'}
        size={size}
        color={isSaved ? savedColor : color}
        style={[
          isLoading && styles.loading,
          disabled && styles.disabled,
        ]}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.4,
  },
});

export default SaveButton;