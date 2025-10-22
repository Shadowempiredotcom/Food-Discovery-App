import { useState, useCallback } from 'react';
import { SocialService } from '../services/socialService';
import { UserProfile } from '../types';
import { useAuth } from './useAuth';

export interface FollowSystemState {
  isLoading: boolean;
  error: string | null;
  followers: UserProfile[];
  following: UserProfile[];
  hasMoreFollowers: boolean;
  hasMoreFollowing: boolean;
  totalFollowers: number;
  totalFollowing: number;
}

export interface UseFollowSystemReturn {
  state: FollowSystemState;
  followUser: (userId: string, currentlyFollowing: boolean) => Promise<boolean>;
  loadFollowers: (userId: string, refresh?: boolean) => Promise<void>;
  loadFollowing: (userId: string, refresh?: boolean) => Promise<void>;
  loadMoreFollowers: (userId: string) => Promise<void>;
  loadMoreFollowing: (userId: string) => Promise<void>;
  clearError: () => void;
  clearData: () => void;
}

export const useFollowSystem = (): UseFollowSystemReturn => {
  const { user } = useAuth();
  const [state, setState] = useState<FollowSystemState>({
    isLoading: false,
    error: null,
    followers: [],
    following: [],
    hasMoreFollowers: false,
    hasMoreFollowing: false,
    totalFollowers: 0,
    totalFollowing: 0,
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

  const clearData = useCallback(() => {
    setState(prev => ({
      ...prev,
      followers: [],
      following: [],
      hasMoreFollowers: false,
      hasMoreFollowing: false,
      totalFollowers: 0,
      totalFollowing: 0,
    }));
  }, []);

  const followUser = useCallback(async (
    userId: string,
    currentlyFollowing: boolean
  ): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return currentlyFollowing;
    }

    if (user.id === userId) {
      setError('Cannot follow yourself');
      return currentlyFollowing;
    }

    try {
      const newFollowingState = await SocialService.toggleFollow(
        user.id,
        userId,
        currentlyFollowing
      );

      // Update the following list if it's loaded
      setState(prev => {
        if (newFollowingState && !currentlyFollowing) {
          // User was followed - we'd need to fetch the user data to add to following list
          return {
            ...prev,
            totalFollowing: prev.totalFollowing + 1,
          };
        } else if (!newFollowingState && currentlyFollowing) {
          // User was unfollowed
          return {
            ...prev,
            following: prev.following.filter(followedUser => followedUser.id !== userId),
            totalFollowing: Math.max(0, prev.totalFollowing - 1),
          };
        }
        return prev;
      });

      return newFollowingState;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update follow status';
      setError(errorMessage);
      return currentlyFollowing; // Return original state on error
    }
  }, [user, setError]);

  const loadFollowers = useCallback(async (
    userId: string,
    refresh: boolean = false
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await SocialService.getUserFollowers(userId, 20, 0);
      
      setState(prev => ({
        ...prev,
        followers: result.followers,
        hasMoreFollowers: result.followers.length < result.total,
        totalFollowers: result.total,
        isLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load followers';
      setError(errorMessage);
    }
  }, [setLoading, setError, clearError]);

  const loadFollowing = useCallback(async (
    userId: string,
    refresh: boolean = false
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await SocialService.getUserFollowing(userId, 20, 0);
      
      setState(prev => ({
        ...prev,
        following: result.following,
        hasMoreFollowing: result.following.length < result.total,
        totalFollowing: result.total,
        isLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load following';
      setError(errorMessage);
    }
  }, [setLoading, setError, clearError]);

  const loadMoreFollowers = useCallback(async (userId: string): Promise<void> => {
    if (state.isLoading || !state.hasMoreFollowers) {
      return;
    }

    try {
      setLoading(true);
      clearError();

      const offset = state.followers.length;
      const result = await SocialService.getUserFollowers(userId, 20, offset);
      
      setState(prev => ({
        ...prev,
        followers: [...prev.followers, ...result.followers],
        hasMoreFollowers: prev.followers.length + result.followers.length < result.total,
        isLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load more followers';
      setError(errorMessage);
    }
  }, [state.isLoading, state.hasMoreFollowers, state.followers.length, setLoading, setError, clearError]);

  const loadMoreFollowing = useCallback(async (userId: string): Promise<void> => {
    if (state.isLoading || !state.hasMoreFollowing) {
      return;
    }

    try {
      setLoading(true);
      clearError();

      const offset = state.following.length;
      const result = await SocialService.getUserFollowing(userId, 20, offset);
      
      setState(prev => ({
        ...prev,
        following: [...prev.following, ...result.following],
        hasMoreFollowing: prev.following.length + result.following.length < result.total,
        isLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load more following';
      setError(errorMessage);
    }
  }, [state.isLoading, state.hasMoreFollowing, state.following.length, setLoading, setError, clearError]);

  return {
    state,
    followUser,
    loadFollowers,
    loadFollowing,
    loadMoreFollowers,
    loadMoreFollowing,
    clearError,
    clearData,
  };
};

export default useFollowSystem;