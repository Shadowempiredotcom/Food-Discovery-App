import { useState, useCallback } from 'react';
import { PostService, PostFilters, PostQueryOptions, CreatePostRequest, UpdatePostRequest } from '../services/postService';
import { FoodPost } from '../types';
import { useAuth } from './useAuth';

export interface UsePostServiceState {
  isLoading: boolean;
  error: string | null;
  posts: FoodPost[];
  hasMore: boolean;
  total: number;
}

export interface UsePostServiceReturn {
  state: UsePostServiceState;
  createPost: (postData: CreatePostRequest) => Promise<FoodPost | null>;
  updatePost: (postId: string, updateData: UpdatePostRequest) => Promise<FoodPost | null>;
  deletePost: (postId: string) => Promise<boolean>;
  getPost: (postId: string) => Promise<FoodPost | null>;
  getPosts: (filters?: PostFilters, options?: PostQueryOptions) => Promise<void>;
  getNearbyPosts: (latitude: number, longitude: number, radiusKm?: number, options?: PostQueryOptions) => Promise<void>;
  getDiscoveryPosts: (options?: PostQueryOptions) => Promise<void>;
  getUserPosts: (authorId: string, options?: PostQueryOptions) => Promise<void>;
  searchPosts: (query: string, options?: PostQueryOptions) => Promise<void>;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
  clearPosts: () => void;
}

export const usePostService = (): UsePostServiceReturn => {
  const { user } = useAuth();
  const [state, setState] = useState<UsePostServiceState>({
    isLoading: false,
    error: null,
    posts: [],
    hasMore: false,
    total: 0,
  });

  // Store the last query for pagination
  const [lastQuery, setLastQuery] = useState<{
    type: 'getPosts' | 'getNearbyPosts' | 'getDiscoveryPosts' | 'getUserPosts' | 'searchPosts';
    params: any[];
  } | null>(null);

  const setLoading = useCallback((isLoading: boolean) => {
    setState(prev => ({ ...prev, isLoading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error, isLoading: false }));
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const clearPosts = useCallback(() => {
    setState(prev => ({ ...prev, posts: [], hasMore: false, total: 0 }));
    setLastQuery(null);
  }, []);

  const createPost = useCallback(async (postData: CreatePostRequest): Promise<FoodPost | null> => {
    if (!user) {
      setError('User not authenticated');
      return null;
    }

    try {
      setLoading(true);
      clearError();

      const post = await PostService.createPost(user.id, postData);
      
      // Add the new post to the beginning of the current posts
      setState(prev => ({
        ...prev,
        posts: [post, ...prev.posts],
        total: prev.total + 1,
        isLoading: false,
      }));

      return post;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create post';
      setError(errorMessage);
      return null;
    }
  }, [user, setLoading, setError, clearError]);

  const updatePost = useCallback(async (
    postId: string,
    updateData: UpdatePostRequest
  ): Promise<FoodPost | null> => {
    if (!user) {
      setError('User not authenticated');
      return null;
    }

    try {
      setLoading(true);
      clearError();

      const updatedPost = await PostService.updatePost(postId, user.id, updateData);
      
      // Update the post in the current posts array
      setState(prev => ({
        ...prev,
        posts: prev.posts.map(post => 
          post.id === postId ? updatedPost : post
        ),
        isLoading: false,
      }));

      return updatedPost;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update post';
      setError(errorMessage);
      return null;
    }
  }, [user, setLoading, setError, clearError]);

  const deletePost = useCallback(async (postId: string): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setLoading(true);
      clearError();

      const success = await PostService.deletePost(postId, user.id);
      
      if (success) {
        // Remove the post from the current posts array
        setState(prev => ({
          ...prev,
          posts: prev.posts.filter(post => post.id !== postId),
          total: Math.max(0, prev.total - 1),
          isLoading: false,
        }));
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete post';
      setError(errorMessage);
      return false;
    }
  }, [user, setLoading, setError, clearError]);

  const getPost = useCallback(async (postId: string): Promise<FoodPost | null> => {
    try {
      setLoading(true);
      clearError();

      const post = await PostService.getPostById(postId, user?.id);
      setLoading(false);
      
      return post;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get post';
      setError(errorMessage);
      return null;
    }
  }, [user, setLoading, setError, clearError]);

  const getPosts = useCallback(async (
    filters: PostFilters = {},
    options: PostQueryOptions = {}
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await PostService.getPosts(filters, options, user?.id);
      
      setState(prev => ({
        ...prev,
        posts: result.posts,
        hasMore: result.hasMore,
        total: result.total,
        isLoading: false,
      }));

      setLastQuery({
        type: 'getPosts',
        params: [filters, options],
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get posts';
      setError(errorMessage);
    }
  }, [user, setLoading, setError, clearError]);

  const getNearbyPosts = useCallback(async (
    latitude: number,
    longitude: number,
    radiusKm: number = 5,
    options: PostQueryOptions = {}
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await PostService.getNearbyPosts(latitude, longitude, radiusKm, options, user?.id);
      
      setState(prev => ({
        ...prev,
        posts: result.posts,
        hasMore: result.hasMore,
        total: result.posts.length, // Nearby posts don't return total count
        isLoading: false,
      }));

      setLastQuery({
        type: 'getNearbyPosts',
        params: [latitude, longitude, radiusKm, options],
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get nearby posts';
      setError(errorMessage);
    }
  }, [user, setLoading, setError, clearError]);

  const getDiscoveryPosts = useCallback(async (
    options: PostQueryOptions = {}
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await PostService.getDiscoveryPosts(user?.id, options);
      
      setState(prev => ({
        ...prev,
        posts: result.posts,
        hasMore: result.hasMore,
        total: result.posts.length, // Discovery posts don't return total count
        isLoading: false,
      }));

      setLastQuery({
        type: 'getDiscoveryPosts',
        params: [options],
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get discovery posts';
      setError(errorMessage);
    }
  }, [user, setLoading, setError, clearError]);

  const getUserPosts = useCallback(async (
    authorId: string,
    options: PostQueryOptions = {}
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await PostService.getUserPosts(authorId, options, user?.id);
      
      setState(prev => ({
        ...prev,
        posts: result.posts,
        hasMore: result.hasMore,
        total: result.posts.length, // User posts don't return total count
        isLoading: false,
      }));

      setLastQuery({
        type: 'getUserPosts',
        params: [authorId, options],
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get user posts';
      setError(errorMessage);
    }
  }, [user, setLoading, setError, clearError]);

  const searchPosts = useCallback(async (
    query: string,
    options: PostQueryOptions = {}
  ): Promise<void> => {
    try {
      setLoading(true);
      clearError();

      const result = await PostService.searchPosts(query, options, user?.id);
      
      setState(prev => ({
        ...prev,
        posts: result.posts,
        hasMore: result.hasMore,
        total: result.posts.length, // Search posts don't return total count
        isLoading: false,
      }));

      setLastQuery({
        type: 'searchPosts',
        params: [query, options],
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to search posts';
      setError(errorMessage);
    }
  }, [user, setLoading, setError, clearError]);

  const loadMore = useCallback(async (): Promise<void> => {
    if (!lastQuery || !state.hasMore || state.isLoading) {
      return;
    }

    try {
      setLoading(true);
      clearError();

      const currentOffset = state.posts.length;
      let result: { posts: FoodPost[]; hasMore: boolean };

      switch (lastQuery.type) {
        case 'getPosts':
          const [filters, options] = lastQuery.params;
          result = await PostService.getPosts(
            filters,
            { ...options, offset: currentOffset },
            user?.id
          );
          break;

        case 'getNearbyPosts':
          const [lat, lng, radius, nearbyOptions] = lastQuery.params;
          result = await PostService.getNearbyPosts(
            lat,
            lng,
            radius,
            { ...nearbyOptions, offset: currentOffset },
            user?.id
          );
          break;

        case 'getDiscoveryPosts':
          const [discoveryOptions] = lastQuery.params;
          result = await PostService.getDiscoveryPosts(
            user?.id,
            { ...discoveryOptions, offset: currentOffset }
          );
          break;

        case 'getUserPosts':
          const [authorId, userOptions] = lastQuery.params;
          result = await PostService.getUserPosts(
            authorId,
            { ...userOptions, offset: currentOffset },
            user?.id
          );
          break;

        case 'searchPosts':
          const [searchQuery, searchOptions] = lastQuery.params;
          result = await PostService.searchPosts(
            searchQuery,
            { ...searchOptions, offset: currentOffset },
            user?.id
          );
          break;

        default:
          return;
      }

      setState(prev => ({
        ...prev,
        posts: [...prev.posts, ...result.posts],
        hasMore: result.hasMore,
        isLoading: false,
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load more posts';
      setError(errorMessage);
    }
  }, [lastQuery, state.hasMore, state.isLoading, state.posts.length, user, setLoading, setError, clearError]);

  const refresh = useCallback(async (): Promise<void> => {
    if (!lastQuery) {
      return;
    }

    // Reset offset to 0 and reload
    const [firstParam, ...restParams] = lastQuery.params;
    
    switch (lastQuery.type) {
      case 'getPosts':
        await getPosts(firstParam, { ...restParams[0], offset: 0 });
        break;
      case 'getNearbyPosts':
        await getNearbyPosts(firstParam, restParams[0], restParams[1], { ...restParams[2], offset: 0 });
        break;
      case 'getDiscoveryPosts':
        await getDiscoveryPosts({ ...firstParam, offset: 0 });
        break;
      case 'getUserPosts':
        await getUserPosts(firstParam, { ...restParams[0], offset: 0 });
        break;
      case 'searchPosts':
        await searchPosts(firstParam, { ...restParams[0], offset: 0 });
        break;
    }
  }, [lastQuery, getPosts, getNearbyPosts, getDiscoveryPosts, getUserPosts, searchPosts]);

  return {
    state,
    createPost,
    updatePost,
    deletePost,
    getPost,
    getPosts,
    getNearbyPosts,
    getDiscoveryPosts,
    getUserPosts,
    searchPosts,
    loadMore,
    refresh,
    clearError,
    clearPosts,
  };
};

export default usePostService;