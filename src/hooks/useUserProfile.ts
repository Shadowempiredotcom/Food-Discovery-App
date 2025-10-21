import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserProfileService } from '@/services/userProfileService';
import { UserProfile, VendorProfile } from '@/types';
import { useAuth } from './useAuth';

/**
 * Hook for managing user profile data
 */
export function useUserProfile(userId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const targetUserId = userId || user?.id;

  const {
    data: profile,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['userProfile', targetUserId],
    queryFn: () => UserProfileService.getUserProfile(targetUserId!),
    enabled: !!targetUserId,
    select: (response) => response.data,
  });

  const updateProfileMutation = useMutation({
    mutationFn: (updates: Partial<UserProfile>) =>
      UserProfileService.updateUserProfile(targetUserId!, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', targetUserId] });
    },
  });

  const uploadImageMutation = useMutation({
    mutationFn: ({ imageUri, imageType }: { imageUri: string; imageType?: string }) =>
      UserProfileService.uploadProfileImage(targetUserId!, imageUri, imageType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', targetUserId] });
    },
  });

  return {
    profile,
    isLoading,
    error: error?.message,
    refetch,
    updateProfile: updateProfileMutation.mutate,
    uploadImage: uploadImageMutation.mutate,
    isUpdating: updateProfileMutation.isPending,
    isUploading: uploadImageMutation.isPending,
    updateError: updateProfileMutation.error?.message,
    uploadError: uploadImageMutation.error?.message,
  };
}

/**
 * Hook for managing vendor profile data
 */
export function useVendorProfile(userId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const targetUserId = userId || user?.id;

  const {
    data: vendorProfile,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['vendorProfile', targetUserId],
    queryFn: () => UserProfileService.getVendorProfile(targetUserId!),
    enabled: !!targetUserId,
    select: (response) => response.data,
  });

  const upsertVendorMutation = useMutation({
    mutationFn: (vendorData: Parameters<typeof UserProfileService.upsertVendorProfile>[1]) =>
      UserProfileService.upsertVendorProfile(targetUserId!, vendorData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendorProfile', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['userProfile', targetUserId] });
    },
  });

  return {
    vendorProfile,
    isLoading,
    error: error?.message,
    refetch,
    upsertVendor: upsertVendorMutation.mutate,
    isUpdating: upsertVendorMutation.isPending,
    updateError: upsertVendorMutation.error?.message,
  };
}

/**
 * Hook for managing follow relationships
 */
export function useFollowRelationship(targetUserId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id && targetUserId && user.id !== targetUserId) {
      checkFollowStatus();
    } else {
      setIsLoading(false);
    }
  }, [user?.id, targetUserId]);

  const checkFollowStatus = async () => {
    if (!user?.id) return;
    
    try {
      const following = await UserProfileService.isFollowing(user.id, targetUserId);
      setIsFollowing(following);
    } catch (error) {
      console.error('Error checking follow status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const followMutation = useMutation({
    mutationFn: () => UserProfileService.followUser(user!.id, targetUserId),
    onSuccess: () => {
      setIsFollowing(true);
      queryClient.invalidateQueries({ queryKey: ['userProfile', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['userProfile', user!.id] });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: () => UserProfileService.unfollowUser(user!.id, targetUserId),
    onSuccess: () => {
      setIsFollowing(false);
      queryClient.invalidateQueries({ queryKey: ['userProfile', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['userProfile', user!.id] });
    },
  });

  const toggleFollow = () => {
    if (isFollowing) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  return {
    isFollowing,
    isLoading,
    toggleFollow,
    isToggling: followMutation.isPending || unfollowMutation.isPending,
    error: followMutation.error?.message || unfollowMutation.error?.message,
  };
}

/**
 * Hook for getting followers list
 */
export function useFollowers(userId: string, limit: number = 20, offset: number = 0) {
  const {
    data: followers,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['followers', userId, limit, offset],
    queryFn: () => UserProfileService.getFollowers(userId, limit, offset),
    enabled: !!userId,
    select: (response) => response.data,
  });

  return {
    followers,
    isLoading,
    error: error?.message,
    refetch,
  };
}

/**
 * Hook for getting following list
 */
export function useFollowing(userId: string, limit: number = 20, offset: number = 0) {
  const {
    data: following,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['following', userId, limit, offset],
    queryFn: () => UserProfileService.getFollowing(userId, limit, offset),
    enabled: !!userId,
    select: (response) => response.data,
  });

  return {
    following,
    isLoading,
    error: error?.message,
    refetch,
  };
}

/**
 * Hook for searching users
 */
export function useUserSearch() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const {
    data: searchResults,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['userSearch', debouncedQuery],
    queryFn: () => UserProfileService.searchUsers(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
    select: (response) => response.data,
  });

  return {
    query,
    setQuery,
    searchResults,
    isLoading,
    error: error?.message,
  };
}

/**
 * Hook for user statistics
 */
export function useUserStats(userId: string) {
  const {
    data: stats,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['userStats', userId],
    queryFn: () => UserProfileService.getUserStats(userId),
    enabled: !!userId,
    select: (response) => response.data,
  });

  return {
    stats,
    isLoading,
    error: error?.message,
    refetch,
  };
}