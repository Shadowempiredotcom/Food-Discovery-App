import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SavedPostsService, SavedPostWithPost, SavedPostsQueryOptions } from '../services/savedPostsService';
import { SavedPostsFilter } from './useSavedPosts';
import { useAuth } from './useAuth';

// Query keys for React Query
export const SAVED_POSTS_QUERY_KEYS = {
  savedPosts: (userId?: string, filter?: SavedPostsFilter) => 
    ['savedPosts', userId, filter],
  savedPostsSearch: (userId?: string, query?: string) => 
    ['savedPosts', 'search', userId, query],
  savedPostsStats: (userId?: string) => 
    ['savedPosts', 'stats', userId],
} as const;

interface UseSavedPostsQueryOptions {
  enabled?: boolean;
  staleTime?: number;
  cacheTime?: number;
}

/**
 * Hook for saved posts with infinite scroll
 */
export const useSavedPostsQuery = (
  filter: SavedPostsFilter = 'all',
  options: UseSavedPostsQueryOptions = {}
) => {
  const { user } = useAuth();

  return useInfiniteQuery({
    queryKey: SAVED_POSTS_QUERY_KEYS.savedPosts(user?.id, filter),
    queryFn: async ({ pageParam = 0 }) => {
      if (!user) {
        throw new Error('User not authenticated');
      }

      const queryOptions: SavedPostsQueryOptions = {
        limit: 20,
        offset: pageParam,
        includeDeleted: true,
      };

      if (filter === 'all') {
        return await SavedPostsService.getUserSavedPosts(user.id, queryOptions);
      } else {
        return await SavedPostsService.getSavedPostsByCategory(user.id, filter, queryOptions);
      }
    },
    getNextPageParam: (lastPage, allPages) => {
      const totalLoaded = allPages.reduce((sum, page) => sum + page.savedPosts.length, 0);
      return lastPage.hasMore ? totalLoaded : undefined;
    },
    enabled: !!user && (options.enabled ?? true),
    staleTime: options.staleTime ?? 5 * 60 * 1000, // 5 minutes
    cacheTime: options.cacheTime ?? 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook for searching saved posts
 */
export const useSavedPostsSearchQuery = (
  searchQuery: string,
  options: UseSavedPostsQueryOptions = {}
) => {
  const { user } = useAuth();

  return useInfiniteQuery({
    queryKey: SAVED_POSTS_QUERY_KEYS.savedPostsSearch(user?.id, searchQuery),
    queryFn: async ({ pageParam = 0 }) => {
      if (!user || !searchQuery.trim()) {
        return { savedPosts: [], hasMore: false, total: 0 };
      }

      const queryOptions: SavedPostsQueryOptions = {
        limit: 20,
        offset: pageParam,
        includeDeleted: true,
      };

      return await SavedPostsService.searchSavedPosts(user.id, searchQuery, queryOptions);
    },
    getNextPageParam: (lastPage, allPages) => {
      const totalLoaded = allPages.reduce((sum, page) => sum + page.savedPosts.length, 0);
      return lastPage.hasMore ? totalLoaded : undefined;
    },
    enabled: !!user && !!searchQuery.trim() && (options.enabled ?? true),
    staleTime: options.staleTime ?? 2 * 60 * 1000, // 2 minutes for search
    cacheTime: options.cacheTime ?? 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Hook for saved posts statistics
 */
export const useSavedPostsStatsQuery = (options: UseSavedPostsQueryOptions = {}) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: SAVED_POSTS_QUERY_KEYS.savedPostsStats(user?.id),
    queryFn: async () => {
      if (!user) {
        throw new Error('User not authenticated');
      }

      return await SavedPostsService.getSavedPostsStats(user.id);
    },
    enabled: !!user && (options.enabled ?? true),
    staleTime: options.staleTime ?? 5 * 60 * 1000, // 5 minutes
    cacheTime: options.cacheTime ?? 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook for removing saved posts with optimistic updates
 */
export const useRemoveSavedPostMutation = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId }: { postId: string }) => {
      if (!user) throw new Error('User not authenticated');
      return await SavedPostsService.removeSavedPost(user.id, postId);
    },
    onMutate: async ({ postId }) => {
      if (!user) return;

      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['savedPosts'] });

      // Snapshot the previous value
      const previousData = queryClient.getQueriesData({ queryKey: ['savedPosts'] });

      // Optimistically update the cache
      queryClient.setQueriesData({ queryKey: ['savedPosts'] }, (old: any) => {
        if (!old?.pages) return old;

        return {
          ...old,
          pages: old.pages.map((page: any) => ({
            ...page,
            savedPosts: page.savedPosts.filter((sp: SavedPostWithPost) => sp.post_id !== postId),
            total: Math.max(0, page.total - 1),
          })),
        };
      });

      // Update stats
      queryClient.setQueryData(
        SAVED_POSTS_QUERY_KEYS.savedPostsStats(user.id),
        (old: any) => {
          if (!old) return old;
          return {
            ...old,
            totalSaved: Math.max(0, old.totalSaved - 1),
          };
        }
      );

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
      queryClient.invalidateQueries({ queryKey: ['savedPosts'] });
    },
  });
};

/**
 * Hook for bulk removing saved posts
 */
export const useBulkRemoveSavedPostsMutation = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postIds }: { postIds: string[] }) => {
      if (!user) throw new Error('User not authenticated');
      return await SavedPostsService.bulkRemoveSavedPosts(user.id, postIds);
    },
    onMutate: async ({ postIds }) => {
      if (!user) return;

      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['savedPosts'] });

      // Snapshot the previous value
      const previousData = queryClient.getQueriesData({ queryKey: ['savedPosts'] });

      // Optimistically update the cache
      queryClient.setQueriesData({ queryKey: ['savedPosts'] }, (old: any) => {
        if (!old?.pages) return old;

        return {
          ...old,
          pages: old.pages.map((page: any) => ({
            ...page,
            savedPosts: page.savedPosts.filter((sp: SavedPostWithPost) => !postIds.includes(sp.post_id)),
            total: Math.max(0, page.total - postIds.length),
          })),
        };
      });

      // Update stats
      queryClient.setQueryData(
        SAVED_POSTS_QUERY_KEYS.savedPostsStats(user.id),
        (old: any) => {
          if (!old) return old;
          return {
            ...old,
            totalSaved: Math.max(0, old.totalSaved - postIds.length),
          };
        }
      );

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
      queryClient.invalidateQueries({ queryKey: ['savedPosts'] });
    },
  });
};

/**
 * Utility function to get flattened saved posts from infinite query
 */
export const getFlattenedSavedPosts = (data: any): SavedPostWithPost[] => {
  if (!data?.pages) return [];
  return data.pages.flatMap((page: any) => page.savedPosts || []);
};

/**
 * Utility function to invalidate all saved posts caches
 */
export const useInvalidateSavedPosts = () => {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ['savedPosts'] });
  };
};