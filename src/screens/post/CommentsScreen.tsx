import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { COLORS } from '../../constants';
import { CommentInput, CommentList } from '../../components/social';
import { useSocialInteractions } from '../../hooks/useSocialInteractions';
import { CreateCommentRequest } from '../../services/socialService';

type CommentsScreenRouteProp = RouteProp<{
  Comments: {
    postId: string;
    postAuthor?: string;
  };
}, 'Comments'>;

export default function CommentsScreen() {
  const route = useRoute<CommentsScreenRouteProp>();
  const navigation = useNavigation();
  const { postId, postAuthor } = route.params;

  const {
    state,
    createComment,
    loadComments,
    loadMoreComments,
    deleteComment,
    clearError,
  } = useSocialInteractions();

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Load comments when screen mounts
    loadComments(postId);

    // Set navigation title
    navigation.setOptions({
      title: postAuthor ? `${postAuthor}'s Post` : 'Comments',
    });
  }, [postId, postAuthor, navigation, loadComments]);

  const handleSubmitComment = async (content: string) => {
    setIsSubmitting(true);
    try {
      const commentData: CreateCommentRequest = {
        post_id: postId,
        content,
      };

      const newComment = await createComment(commentData);
      if (!newComment) {
        Alert.alert('Error', 'Failed to post comment. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to post comment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoadMoreComments = () => {
    loadMoreComments(postId);
  };

  const handleDeleteComment = async (commentId: string) => {
    const success = await deleteComment(commentId);
    if (!success) {
      Alert.alert('Error', 'Failed to delete comment. Please try again.');
    }
  };

  const handleAuthorPress = (userId: string) => {
    // Navigate to user profile
    navigation.navigate('Profile' as never, { userId } as never);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.content}>
          <CommentList
            comments={state.comments}
            isLoading={state.isLoading}
            hasMore={state.hasMoreComments}
            onLoadMore={handleLoadMoreComments}
            onAuthorPress={handleAuthorPress}
            onDeleteComment={handleDeleteComment}
            emptyMessage="No comments yet. Be the first to share your thoughts!"
            style={styles.commentList}
          />

          <CommentInput
            onSubmit={handleSubmitComment}
            isLoading={isSubmitting}
            placeholder="Add a comment..."
            autoFocus={false}
          />
        </View>

        {state.error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{state.error}</Text>
            <TouchableOpacity onPress={clearError} style={styles.dismissButton}>
              <Text style={styles.dismissText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  commentList: {
    flex: 1,
  },
  errorContainer: {
    backgroundColor: COLORS.error + '20',
    padding: 12,
    margin: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.error + '30',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    color: COLORS.error,
    fontSize: 14,
    flex: 1,
  },
  dismissButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  dismissText: {
    color: COLORS.error,
    fontSize: 14,
    fontWeight: '600',
  },
});