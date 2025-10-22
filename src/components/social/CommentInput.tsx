import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, FEED_CONFIG } from '../../constants';

interface CommentInputProps {
  onSubmit: (content: string) => Promise<void>;
  placeholder?: string;
  isLoading?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  style?: any;
}

export const CommentInput: React.FC<CommentInputProps> = ({
  onSubmit,
  placeholder = 'Add a comment...',
  isLoading = false,
  disabled = false,
  autoFocus = false,
  style,
}) => {
  const [comment, setComment] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const maxLength = FEED_CONFIG.MAX_COMMENT_LENGTH;
  const remainingChars = maxLength - comment.length;
  const canSubmit = comment.trim().length > 0 && !isLoading && !disabled;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    const trimmedComment = comment.trim();
    if (trimmedComment.length === 0) return;

    try {
      await onSubmit(trimmedComment);
      setComment('');
      inputRef.current?.blur();
    } catch (error) {
      // Error handling is done by parent component
      console.error('Error submitting comment:', error);
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, style]}
    >
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputContainerFocused,
          disabled && styles.inputContainerDisabled,
        ]}
      >
        <TextInput
          ref={inputRef}
          style={styles.textInput}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          value={comment}
          onChangeText={setComment}
          onFocus={handleFocus}
          onBlur={handleBlur}
          multiline
          maxLength={maxLength}
          editable={!disabled && !isLoading}
          autoFocus={autoFocus}
          returnKeyType="send"
          onSubmitEditing={handleSubmit}
          blurOnSubmit={false}
        />

        <TouchableOpacity
          style={[
            styles.submitButton,
            canSubmit && styles.submitButtonActive,
          ]}
          onPress={handleSubmit}
          disabled={!canSubmit}
          activeOpacity={0.7}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={COLORS.background} />
          ) : (
            <Ionicons
              name="send"
              size={20}
              color={canSubmit ? COLORS.background : COLORS.textSecondary}
            />
          )}
        </TouchableOpacity>
      </View>

      {/* Character count */}
      {isFocused && (
        <View style={styles.footer}>
          <Text
            style={[
              styles.charCount,
              remainingChars < 20 && styles.charCountWarning,
              remainingChars < 0 && styles.charCountError,
            ]}
          >
            {remainingChars} characters remaining
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginHorizontal: SPACING.md,
    marginVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputContainerFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.background,
  },
  inputContainerDisabled: {
    opacity: 0.6,
  },
  textInput: {
    flex: 1,
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    maxHeight: 100,
    paddingVertical: 0,
    marginRight: SPACING.sm,
  },
  submitButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonActive: {
    backgroundColor: COLORS.primary,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  charCount: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    textAlign: 'right',
  },
  charCountWarning: {
    color: COLORS.warning,
  },
  charCountError: {
    color: COLORS.error,
  },
});

export default CommentInput;