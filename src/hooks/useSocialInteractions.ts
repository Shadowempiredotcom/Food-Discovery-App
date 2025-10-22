import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { SocialService, CommentWithAuthor, CreateCommentRequest, UpdateCommentRequest } from '../services/socialService';
import { useAuth } from './useAuth';

export interface SocialInteractionsState {
  isLoading: boolean;
  error: string | null;
  comments: CommentWithAuthor[];
  hasMoreComments: boolean;
  totalComments: number;
}

export interface UseSocialInteractionsReturn {
  state: SocialInteractionsState;
  likePost: (postId: string, currentlyLiked: boolean) => Promise<boolean>;
  savePost: (postId: string, currentlySaved: boolean) => Promise<boolean>;
  createComment: (commentData: CreateCommentRequest) => Promise<CommentWithAuthor | null>;
  updateComment: (commentId: string, updateData: UpdateCommentRequest) => Promise<CommentWithAuthor | null>;
  deleteComment: (commentId: string) => Promise<boolean>;
  loadComments: (postId: string, refresh?: boolean) => Promise<void>;
  loadMoreComments: (postId: string) => Promise<void>;
  clearError: () => void;
  clearComments: () => void;
}

export const useSocialInteractions = (): UseSocialInteractionsReturn => {
  const { user } = useAuth();
  const [state, setState] = useState<SocialInteractionsState>({
    isLoading: false,
    error: null,
    comments: [],
    hasMoreComments: false,
    totalComments: 0,
  });

  const setLoading = useCallback((isLoading: boolean) => {
    setState(prev => ({ ...prev, isLoading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error, isLoading: false }));
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const clearComments = useCallback(() => {
    setState(prev => ({ 
      ...prev, 
      comments: [], 
      hasMoreComments: false, 
      totalComments: 0 
    }));
  }, []);

  const likePost = useCallback(async (
    postId: string, 
    currentlyLiked: boolean
  ): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return currentlyLiked;
    }

    try {
      const newLikedState = await SocialService.toggleLike(user.id, postId, currentlyLiked);
      return newLikedState;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update like status';
      setError(errorMessage);
      return currentlyLiked; // Return original state on error
    }
  }, [user, setError]);

  const savePost = useCallback(async (
    postId: string, 
    currentlySaved: boolean
  ): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return currentlySaved;
    }

    try {
      const newSavedState = await SocialService.toggleSave(user.id, postId, currentlySaved);
      return newSavedState;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update save status';
      setError(errorMessage);
      return currentlySaved; // Return original state on error
    }
  }, [user, setError]);

  const createComment = useCallback(async (
    commentData: CreateCommentRequest
  ): Promise<CommentWithAuthor | null> => {
    if (!user) {
      setError('User not authenticated');
      return null;
    }

    try {
      setLoading(true);
      clearError();

      const newComment = await SocialService.createComment(user.id, commentData);
      
      // Add the new comment to the beginning of the comments list
      setState(prev => ({
        ...prev,
        comments: [...prev.comments, newComment], // Add to end for chronological order
        totalComments: prev.totalComments + 1,
        isLoading: false,
      }));

      return newComment;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create comment';
      setError(errorMessage);
      return null;
    }
  }, [user, setLoading, setError, clearError]);

  const updateComment = useCallback(async (
    commentId: string,
    updateData: UpdateCommentRequest
  ): Promise<CommentWithAuthor | null> => {
    if (!user) {
      setError('User not authenticated');
      return null;
    }

    try {
      setLoading(true);
      clearError();

      const updatedComment = await SocialService.updateComment(commentId, user.id, updateData);
      
      // Update the comment in the comments list
      setState(prev => ({
        ...prev,
        comments: prev.comments.map(comment => 
          comment.id === commentId ? updatedComment : comment
        ),
        isLoading: false,
      }));

      return updatedComment;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update comment';
      setError(errorMessage);
      return null;
    }
  }, [user, setLoading, setError, clearError]);

  const deleteComment = useCallback(async (commentId: string): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setLoading(true);
      clearError();

      const success = await SocialService.deleteComment(commentId, user.id);
      
      if (success) {
        // Remove the comment from the comments list
        setState(prev => ({
          ...prev,
          comments: prev.comments.filter(comment => comment.id !== commentId),
          totalComments: Math.max(0, prev.totalComments - 1),
          isLoading: false,
        }));
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete comment';
      setError(errorMessage);
      return false;
    }
  }, [user, setLoading, setError, clearError]);

  const loadComments = useCallback(async (
    postId: string, 
    refresh: boolean = false
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await SocialService.getPostComments(postId, 20, 0);
      
      setState(prev => ({
        ...prev,
        comments: result.comments,
        hasMoreComments: result.comments.length < result.total,
        totalComments: result.total,
        isLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load comments';
      setError(errorMessage);
    }
  }, [setLoading, setError, clearError]);

  const loadMoreComments = useCallback(async (postId: string): Promise<void> => {
    if (state.isLoading || !state.hasMoreComments) {
      return;
    }

    try {
      setLoading(true);
      clearError();

      const offset = state.comments.length;
      const result = await SocialService.getPostComments(postId, 20, offset);
      
      setState(prev => ({
        ...prev,
        comments: [...prev.comments, ...result.comments],
        hasMoreComments: prev.comments.length + result.comments.length < result.total,
        isLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load more comments';
      setError(errorMessage);
    }
  }, [state.isLoading, state.hasMoreComments, state.comments.length, setLoading, setError, clearError]);

  return {
    state,
    likePost,
    savePost,
    createComment,
    updateComment,
    deleteComment,
    loadComments,
    loadMoreComments,
    clearError,
    clearComments,
  };
};

export default useSocialInteractions;