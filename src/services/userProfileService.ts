import { supabase } from './supabase';
import { 
  UserProfile, 
  VendorProfile, 
  ApiResponse, 
  DeliveryLink 
} from '@/types';

export class UserProfileService {
  /**
   * Get user profile by ID
   */
  static async getUserProfile(userId: string): Promise<ApiResponse<UserProfile>> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      return {
        data: data as UserProfile,
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to fetch user profile',
      };
    }
  }

  /**
   * Update user profile
   */
  static async updateUserProfile(
    userId: string, 
    updates: Partial<UserProfile>
  ): Promise<ApiResponse<UserProfile>> {
    try {
      const { data, error } = await supabase
        .from('users')
        .update({
          username: updates.username,
          display_name: updates.display_name,
          avatar_url: updates.avatar_url,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      // Get updated profile with counts
      const profileResult = await this.getUserProfile(userId);
      return profileResult;
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to update user profile',
      };
    }
  }

  /**
   * Get vendor profile by user ID
   */
  static async getVendorProfile(userId: string): Promise<ApiResponse<VendorProfile>> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select(`
          *,
          vendor_profiles (
            business_name,
            address,
            latitude,
            longitude,
            contact_phone,
            contact_email,
            website_url,
            menu_highlights,
            delivery_links
          )
        `)
        .eq('id', userId)
        .eq('user_type', 'vendor')
        .single();

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      if (!data.vendor_profiles) {
        return {
          data: null as any,
          error: 'Vendor profile not found',
        };
      }

      const vendorProfile: VendorProfile = {
        ...data,
        ...data.vendor_profiles,
      };

      return {
        data: vendorProfile,
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to fetch vendor profile',
      };
    }
  }

  /**
   * Create or update vendor profile
   */
  static async upsertVendorProfile(
    userId: string,
    vendorData: {
      business_name: string;
      address: string;
      latitude: number;
      longitude: number;
      contact_phone?: string;
      contact_email?: string;
      website_url?: string;
      menu_highlights?: string[];
      delivery_links?: DeliveryLink[];
    }
  ): Promise<ApiResponse<VendorProfile>> {
    try {
      // First update user type to vendor
      await supabase
        .from('users')
        .update({ user_type: 'vendor' })
        .eq('id', userId);

      // Upsert vendor profile
      const { data, error } = await supabase
        .from('vendor_profiles')
        .upsert({
          user_id: userId,
          business_name: vendorData.business_name,
          address: vendorData.address,
          latitude: vendorData.latitude,
          longitude: vendorData.longitude,
          contact_phone: vendorData.contact_phone,
          contact_email: vendorData.contact_email,
          website_url: vendorData.website_url,
          menu_highlights: vendorData.menu_highlights || [],
          delivery_links: vendorData.delivery_links || [],
        })
        .select()
        .single();

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      // Get complete vendor profile
      const vendorProfile = await this.getVendorProfile(userId);
      return vendorProfile;
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to create/update vendor profile',
      };
    }
  }

  /**
   * Upload profile image
   */
  static async uploadProfileImage(
    userId: string,
    imageUri: string,
    imageType: string = 'image/jpeg'
  ): Promise<ApiResponse<string>> {
    try {
      // Convert image URI to blob for upload
      const response = await fetch(imageUri);
      const blob = await response.blob();

      const fileName = `${userId}-${Date.now()}.jpg`;
      const filePath = `profiles/${fileName}`;

      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, {
          contentType: imageType,
          upsert: true,
        });

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(data.path);

      // Update user profile with new avatar URL
      await supabase
        .from('users')
        .update({ avatar_url: urlData.publicUrl })
        .eq('id', userId);

      return {
        data: urlData.publicUrl,
        message: 'Profile image uploaded successfully',
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to upload profile image',
      };
    }
  }

  /**
   * Get user's followers
   */
  static async getFollowers(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<ApiResponse<UserProfile[]>> {
    try {
      const { data, error } = await supabase
        .from('follows')
        .select(`
          follower_id,
          created_at,
          follower:users!follows_follower_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type
          )
        `)
        .eq('following_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      const followers = data.map((item: any) => ({
        id: item.follower.id,
        email: item.follower.email || '',
        username: item.follower.username,
        display_name: item.follower.display_name,
        avatar_url: item.follower.avatar_url,
        user_type: item.follower.user_type,
        created_at: item.follower.created_at || new Date().toISOString(),
        updated_at: item.follower.updated_at || new Date().toISOString(),
        follower_count: 0, // Will be populated by view if needed
        following_count: 0,
        posts_count: 0,
      })) as UserProfile[];

      return {
        data: followers,
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to fetch followers',
      };
    }
  }

  /**
   * Get users that the user is following
   */
  static async getFollowing(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<ApiResponse<UserProfile[]>> {
    try {
      const { data, error } = await supabase
        .from('follows')
        .select(`
          following_id,
          created_at,
          following:users!follows_following_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type
          )
        `)
        .eq('follower_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      const following = data.map((item: any) => ({
        id: item.following.id,
        email: item.following.email || '',
        username: item.following.username,
        display_name: item.following.display_name,
        avatar_url: item.following.avatar_url,
        user_type: item.following.user_type,
        created_at: item.following.created_at || new Date().toISOString(),
        updated_at: item.following.updated_at || new Date().toISOString(),
        follower_count: 0, // Will be populated by view if needed
        following_count: 0,
        posts_count: 0,
      })) as UserProfile[];

      return {
        data: following,
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to fetch following',
      };
    }
  }

  /**
   * Follow a user
   */
  static async followUser(
    followerId: string,
    followingId: string
  ): Promise<ApiResponse<null>> {
    try {
      if (followerId === followingId) {
        return {
          data: null,
          error: 'Cannot follow yourself',
        };
      }

      const { error } = await supabase
        .from('follows')
        .insert({
          follower_id: followerId,
          following_id: followingId,
        });

      if (error) {
        return {
          data: null,
          error: error.message,
        };
      }

      return {
        data: null,
        message: 'Successfully followed user',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Failed to follow user',
      };
    }
  }

  /**
   * Unfollow a user
   */
  static async unfollowUser(
    followerId: string,
    followingId: string
  ): Promise<ApiResponse<null>> {
    try {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', followerId)
        .eq('following_id', followingId);

      if (error) {
        return {
          data: null,
          error: error.message,
        };
      }

      return {
        data: null,
        message: 'Successfully unfollowed user',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Failed to unfollow user',
      };
    }
  }

  /**
   * Check if user is following another user
   */
  static async isFollowing(
    followerId: string,
    followingId: string
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', followerId)
        .eq('following_id', followingId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking follow status:', error);
        return false;
      }

      return !!data;
    } catch (error) {
      console.error('Error checking follow status:', error);
      return false;
    }
  }

  /**
   * Search users by username or display name
   */
  static async searchUsers(
    query: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<ApiResponse<UserProfile[]>> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
        .order('follower_count', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      return {
        data: data as UserProfile[],
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to search users',
      };
    }
  }

  /**
   * Get user statistics
   */
  static async getUserStats(userId: string): Promise<ApiResponse<{
    posts_count: number;
    followers_count: number;
    following_count: number;
    likes_received: number;
  }>> {
    try {
      // Get posts count
      const { count: postsCount } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('author_id', userId);

      // Get followers count
      const { count: followersCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', userId);

      // Get following count
      const { count: followingCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', userId);

      // Get likes received count
      const { count: likesReceived } = await supabase
        .from('likes')
        .select('*, posts!inner(*)', { count: 'exact', head: true })
        .eq('posts.author_id', userId);

      return {
        data: {
          posts_count: postsCount || 0,
          followers_count: followersCount || 0,
          following_count: followingCount || 0,
          likes_received: likesReceived || 0,
        },
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'Failed to fetch user statistics',
      };
    }
  }
}

export default UserProfileService;