import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FeedService, FeedRequest } from '../services/feedService';
import { SocialService } from '../services/socialService';
import { FoodPost } from '../types';
import { useAuth } from './useAuth';
import { useCurrentLocation } from './useLocationService';

// Query keys for React Query
export const FEED_QUERY_KEYS = {
  nearbyFeed: (location?: { latitude: number; longitude: number }, filter?: string) => 
    ['feed', 'nearby', location, filter],
  discoveryFeed: (userId?: string, filter?: string) => 
    ['feed', 'discovery', userId, filter],
  trendingPosts: (location?: { latitude: number; longitude: number }) => 
    ['feed', 'trending', location],
  postEngagement: (postId: string) => ['post', 'engagement', postId],
} as const;

interface UseFeedQueryOptions {
  enabled?: boolean;
  staleTime?: number;
  cacheTime?: number;
}

/**
 * Hook for nearby feed with infinite scroll
 */
export const useNearbyFeedQuery = (
  filter: string = 'all',
  options: UseFeedQueryOptions = {}
) => {
  const { user } = useAuth();
  const { location: lastKnownLocation } = useCurrentLocation();

  return useInfiniteQuery({
    queryKey: FEED_QUERY_KEYS.nearbyFeed(lastKnownLocation, filter),
    queryFn: async ({ pageParam = 0 }) => {
      if (!lastKnownLocation) {
        throw new Error('Location is required for nearby feed');
      }

      const request: FeedRequest = {
        user_id: user?.id,
        location: lastKnownLocation,
        filter: filter as any,
        limit: 20,
        offset: pageParam,
      };

      return await FeedService.generateNearbyFeed(request);
    },
    getNextPageParam: (lastPage) => {
      return lastPage.has_more ? lastPage.next_offset : undefined;
    },
    enabled: !!lastKnownLocation && (options.enabled ?? true),
    staleTime: options.staleTime ?? 5 * 60 * 1000, // 5 minutes
    cacheTime: options.cacheTime ?? 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook for discovery feed with infinite scroll
 */
export const useDiscoveryFeedQuery = (
  filter: string = 'all',
  options: UseFeedQueryOptions = {}
) => {
  const { user } = useAuth();
  const { location: lastKnownLocation } = useCurrentLocation();

  return useInfiniteQuery({
    queryKey: FEED_QUERY_KEYS.discoveryFeed(user?.id, filter),
    queryFn: async ({ pageParam = 0 }) => {
      const request: FeedRequest = {
        user_id: user?.id,
        location: lastKnownLocation,
        filter: filter as any,
        limit: 20,
        offset: pageParam,
      };

      return await FeedService.generateDiscoveryFeed(request);
    },
    getNextPageParam: (lastPage) => {
      return lastPage.has_more ? lastPage.next_offset : undefined;
    },
    enabled: options.enabled ?? true,
    staleTime: options.staleTime ?? 3 * 60 * 1000, // 3 minutes
    cacheTime: options.cacheTime ?? 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook for trending posts
 */
export const useTrendingPostsQuery = (options: UseFeedQueryOptions = {}) => {
  const { user } = useAuth();
  const { location: lastKnownLocation } = useCurrentLocation();

  return useQuery({
    queryKey: FEED_QUERY_KEYS.trendingPosts(lastKnownLocation),
    queryFn: async () => {
      return await FeedService.getTrendingPosts(
        lastKnownLocation,
        10, // 10km radius
        10, // 10 trending posts
        user?.id
      );
    },
    enabled: options.enabled ?? true,
    staleTime: options.staleTime ?? 2 * 60 * 1000, // 2 minutes
    cacheTime: options.cacheTime ?? 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Hook for liking/unliking posts with optimistic updates
 */
export const useLikePostMutation = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, isLiked }: { postId: string; isLiked: boolean }) => {
      if (!user) throw new Error('User not authenticated');
      return await SocialService.toggleLike(user.id, postId, isLiked);
    },
    onMutate: async ({ postId, isLiked }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['feed'] });

      // Snapshot the previous value
      const previousData = queryClient.getQueriesData({ queryKey: ['feed'] });

      // Optimistically update the cache
      queryClient.setQueriesData({ queryKey: ['feed'] }, (old: any) => {
        if (!old) return old;

        const updatePost = (post: FoodPost) => {
          if (post.id === postId) {
            return {
              ...post,
              is_liked: !isLiked,
              like_count: Math.max(0, post.like_count + (isLiked ? -1 : 1)),
            };
          }
          return post;
        };

        if (old.pages) {
          // Infinite query data
          return {
            ...old,
            pages: old.pages.map((page: any) => ({
              ...page,
              posts: page.posts.map(updatePost),
            })),
          };
        } else if (Array.isArray(old)) {
          // Simple array of posts
          return old.map(updatePost);
        }

        return old;
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      // Revert optimistic update on error
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
};

/**
 * Hook for saving/unsaving posts with optimistic updates
 */
export const useSavePostMutation = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, isSaved }: { postId: string; isSaved: boolean }) => {
      if (!user) throw new Error('User not authenticated');
      return await SocialService.toggleSave(user.id, postId, isSaved);
    },
    onMutate: async ({ postId, isSaved }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['feed'] });

      // Snapshot the previous value
      const previousData = queryClient.getQueriesData({ queryKey: ['feed'] });

      // Optimistically update the cache
      queryClient.setQueriesData({ queryKey: ['feed'] }, (old: any) => {
        if (!old) return old;

        const updatePost = (post: FoodPost) => {
          if (post.id === postId) {
            return {
              ...post,
              is_saved: !isSaved,
            };
          }
          return post;
        };

        if (old.pages) {
          // Infinite query data
          return {
            ...old,
            pages: old.pages.map((page: any) => ({
              ...page,
              posts: page.posts.map(updatePost),
            })),
          };
        } else if (Array.isArray(old)) {
          // Simple array of posts
          return old.map(updatePost);
        }

        return old;
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      // Revert optimistic update on error
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
};

/**
 * Hook for creating posts with cache invalidation
 */
export const useCreatePostMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postData: any) => {
      // This would be implemented in the post service
      throw new Error('Create post mutation not implemented');
    },
    onSuccess: () => {
      // Invalidate all feed queries to refresh with new post
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
};

/**
 * Utility function to get flattened posts from infinite query
 */
export const getFlattenedPosts = (data: any): FoodPost[] => {
  if (!data?.pages) return [];
  return data.pages.flatMap((page: any) => page.posts || []);
};

/**
 * Utility function to invalidate all feed caches
 */
export const useInvalidateFeeds = () => {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ['feed'] });
  };
};