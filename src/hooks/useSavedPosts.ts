import { useState, useCallback, useEffect } from 'react';
import { SavedPostsService, SavedPostWithPost, SavedPostsQueryOptions } from '../services/savedPostsService';
import { useAuth } from './useAuth';

export type SavedPostsFilter = 'all' | 'vendors' | 'foodies';

export interface SavedPostsState {
  posts: SavedPostWithPost[];
  isLoading: boolean;
  isRefreshing: boolean;
  hasMore: boolean;
  error: string | null;
  total: number;
  stats: {
    totalSaved: number;
    vendorPosts: number;
    regularPosts: number;
    deletedPosts: number;
  } | null;
}

export interface UseSavedPostsReturn {
  state: SavedPostsState;
  loadSavedPosts: (refresh?: boolean) => Promise<void>;
  loadMoreSavedPosts: () => Promise<void>;
  removeSavedPost: (postId: string) => Promise<boolean>;
  bulkRemoveSavedPosts: (postIds: string[]) => Promise<boolean>;
  searchSavedPosts: (query: string) => Promise<void>;
  setFilter: (filter: SavedPostsFilter) => void;
  clearSearch: () => void;
  refreshStats: () => Promise<void>;
  clearError: () => void;
  currentFilter: SavedPostsFilter;
  searchQuery: string;
}

export const useSavedPosts = (): UseSavedPostsReturn => {
  const { user } = useAuth();
  const [currentFilter, setCurrentFilter] = useState<SavedPostsFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [state, setState] = useState<SavedPostsState>({
    posts: [],
    isLoading: false,
    isRefreshing: false,
    hasMore: false,
    error: null,
    total: 0,
    stats: null,
  });

  const setLoading = useCallback((isLoading: boolean, isRefreshing: boolean = false) => {
    setState(prev => ({ ...prev, isLoading, isRefreshing }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error, isLoading: false, isRefreshing: false }));
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const loadSavedPosts = useCallback(async (refresh: boolean = false): Promise<void> => {
    if (!user) {
      setError('User not authenticated');
      return;
    }

    try {
      setLoading(true, refresh);
      clearError();

      const options: SavedPostsQueryOptions = {
        limit: 20,
        offset: refresh ? 0 : state.posts.length,
        includeDeleted: true, // Include deleted posts to show "Post no longer available"
      };

      let result;
      if (searchQuery) {
        result = await SavedPostsService.searchSavedPosts(user.id, searchQuery, options);
      } else if (currentFilter === 'all') {
        result = await SavedPostsService.getUserSavedPosts(user.id, options);
      } else {
        result = await SavedPostsService.getSavedPostsByCategory(user.id, currentFilter, options);
      }

      setState(prev => ({
        ...prev,
        posts: refresh ? result.savedPosts : [...prev.posts, ...result.savedPosts],
        hasMore: result.hasMore,
        total: result.total,
        isLoading: false,
        isRefreshing: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load saved posts';
      setError(errorMessage);
    }
  }, [user, state.posts.length, currentFilter, searchQuery, setLoading, setError, clearError]);

  const loadMoreSavedPosts = useCallback(async (): Promise<void> => {
    if (state.isLoading || !state.hasMore) {
      return;
    }

    await loadSavedPosts(false);
  }, [state.isLoading, state.hasMore, loadSavedPosts]);

  const removeSavedPost = useCallback(async (postId: string): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      const success = await SavedPostsService.removeSavedPost(user.id, postId);
      
      if (success) {
        // Remove the post from the local state
        setState(prev => ({
          ...prev,
          posts: prev.posts.filter(savedPost => savedPost.post_id !== postId),
          total: Math.max(0, prev.total - 1),
        }));
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove saved post';
      setError(errorMessage);
      return false;
    }
  }, [user, setError]);

  const bulkRemoveSavedPosts = useCallback(async (postIds: string[]): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      const result = await SavedPostsService.bulkRemoveSavedPosts(user.id, postIds);
      
      if (result.success) {
        // Remove the posts from the local state
        setState(prev => ({
          ...prev,
          posts: prev.posts.filter(savedPost => !postIds.includes(savedPost.post_id)),
          total: Math.max(0, prev.total - result.removedCount),
        }));
      }

      return result.success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove saved posts';
      setError(errorMessage);
      return false;
    }
  }, [user, setError]);

  const searchSavedPosts = useCallback(async (query: string): Promise<void> => {
    setSearchQuery(query);
    
    // Reset posts and load with search
    setState(prev => ({ ...prev, posts: [] }));
    
    if (query.trim()) {
      await loadSavedPosts(true);
    } else {
      // If query is empty, load regular posts
      await loadSavedPosts(true);
    }
  }, [loadSavedPosts]);

  const setFilter = useCallback((filter: SavedPostsFilter) => {
    if (filter === currentFilter) return;
    
    setCurrentFilter(filter);
    setSearchQuery(''); // Clear search when changing filter
    
    // Reset posts and load with new filter
    setState(prev => ({ ...prev, posts: [] }));
  }, [currentFilter]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setState(prev => ({ ...prev, posts: [] }));
  }, []);

  const refreshStats = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      const stats = await SavedPostsService.getSavedPostsStats(user.id);
      setState(prev => ({ ...prev, stats }));
    } catch (error) {
      console.error('Error refreshing saved posts stats:', error);
    }
  }, [user]);

  // Load saved posts when filter changes
  useEffect(() => {
    if (user) {
      loadSavedPosts(true);
    }
  }, [currentFilter, user]);

  // Load stats on mount
  useEffect(() => {
    if (user) {
      refreshStats();
    }
  }, [user, refreshStats]);

  // Clear data when user logs out
  useEffect(() => {
    if (!user) {
      setState({
        posts: [],
        isLoading: false,
        isRefreshing: false,
        hasMore: false,
        error: null,
        total: 0,
        stats: null,
      });
      setCurrentFilter('all');
      setSearchQuery('');
    }
  }, [user]);

  return {
    state,
    loadSavedPosts,
    loadMoreSavedPosts,
    removeSavedPost,
    bulkRemoveSavedPosts,
    searchSavedPosts,
    setFilter,
    clearSearch,
    refreshStats,
    clearError,
    currentFilter,
    searchQuery,
  };
};

export default useSavedPosts;