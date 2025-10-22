import { supabase } from './supabase';
import { Like, Comment, Follow, SavedPost, UserProfile } from '../types';
import NotificationTriggerService from './notificationTriggerService';

export interface CreateCommentRequest {
  post_id: string;
  content: string;
}

export interface UpdateCommentRequest {
  content: string;
}

export interface CommentWithAuthor extends Comment {
  author: UserProfile;
}

export class SocialService {
  /**
   * Like a post
   */
  static async likePost(userId: string, postId: string): Promise<Like> {
    try {
      const { data, error } = await supabase
        .from('likes')
        .insert({
          user_id: userId,
          post_id: postId,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to like post: ${error.message}`);
      }

      // Send notification to post author (if not liking own post)
      try {
        const { data: postData } = await supabase
          .from('posts')
          .select(`
            author_id,
            author:users!posts_author_id_fkey (username, display_name)
          `)
          .eq('id', postId)
          .single();

        if (postData && postData.author_id !== userId) {
          const { data: likerData } = await supabase
            .from('users')
            .select('username, display_name')
            .eq('id', userId)
            .single();

          if (likerData) {
            await NotificationTriggerService.sendLikeNotification(
              postData.author_id,
              userId,
              likerData.display_name || likerData.username,
              postId
            );
          }
        }
      } catch (notificationError) {
        console.warn('Failed to send like notification:', notificationError);
        // Don't fail the like operation if notification fails
      }

      return data;
    } catch (error) {
      console.error('Error liking post:', error);
      throw error;
    }
  }

  /**
   * Unlike a post
   */
  static async unlikePost(userId: string, postId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('likes')
        .delete()
        .eq('user_id', userId)
        .eq('post_id', postId);

      if (error) {
        throw new Error(`Failed to unlike post: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error unliking post:', error);
      throw error;
    }
  }

  /**
   * Toggle like status for a post
   */
  static async toggleLike(userId: string, postId: string, currentlyLiked: boolean): Promise<boolean> {
    if (currentlyLiked) {
      await this.unlikePost(userId, postId);
      return false;
    } else {
      await this.likePost(userId, postId);
      return true;
    }
  }

  /**
   * Get likes for a post
   */
  static async getPostLikes(
    postId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ likes: Like[]; total: number }> {
    try {
      const { data, error, count } = await supabase
        .from('likes')
        .select(`
          *,
          user:users!likes_user_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type
          )
        `, { count: 'exact' })
        .eq('post_id', postId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(`Failed to get post likes: ${error.message}`);
      }

      return {
        likes: data || [],
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting post likes:', error);
      throw error;
    }
  }

  /**
   * Create a comment
   */
  static async createComment(
    userId: string,
    commentData: CreateCommentRequest
  ): Promise<CommentWithAuthor> {
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          user_id: userId,
          post_id: commentData.post_id,
          content: commentData.content.trim(),
        })
        .select(`
          *,
          author:users!comments_user_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type,
            created_at,
            updated_at
          )
        `)
        .single();

      if (error) {
        throw new Error(`Failed to create comment: ${error.message}`);
      }

      // Send notification to post author (if not commenting on own post)
      try {
        const { data: postData } = await supabase
          .from('posts')
          .select(`
            author_id,
            author:users!posts_author_id_fkey (username, display_name)
          `)
          .eq('id', commentData.post_id)
          .single();

        if (postData && postData.author_id !== userId) {
          const commenterName = data.author.display_name || data.author.username;
          await NotificationTriggerService.sendCommentNotification(
            postData.author_id,
            userId,
            commenterName,
            commentData.post_id,
            commentData.content.trim()
          );
        }
      } catch (notificationError) {
        console.warn('Failed to send comment notification:', notificationError);
        // Don't fail the comment operation if notification fails
      }

      return this.transformCommentData(data);
    } catch (error) {
      console.error('Error creating comment:', error);
      throw error;
    }
  }

  /**
   * Update a comment
   */
  static async updateComment(
    commentId: string,
    userId: string,
    updateData: UpdateCommentRequest
  ): Promise<CommentWithAuthor> {
    try {
      const { data, error } = await supabase
        .from('comments')
        .update({
          content: updateData.content.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', commentId)
        .eq('user_id', userId) // Ensure user can only update their own comments
        .select(`
          *,
          author:users!comments_user_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type,
            created_at,
            updated_at
          )
        `)
        .single();

      if (error) {
        throw new Error(`Failed to update comment: ${error.message}`);
      }

      return this.transformCommentData(data);
    } catch (error) {
      console.error('Error updating comment:', error);
      throw error;
    }
  }

  /**
   * Delete a comment
   */
  static async deleteComment(commentId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', userId); // Ensure user can only delete their own comments

      if (error) {
        throw new Error(`Failed to delete comment: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error deleting comment:', error);
      throw error;
    }
  }

  /**
   * Get comments for a post
   */
  static async getPostComments(
    postId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ comments: CommentWithAuthor[]; total: number }> {
    try {
      const { data, error, count } = await supabase
        .from('comments')
        .select(`
          *,
          author:users!comments_user_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type,
            created_at,
            updated_at
          )
        `, { count: 'exact' })
        .eq('post_id', postId)
        .order('created_at', { ascending: true }) // Oldest first for comments
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(`Failed to get post comments: ${error.message}`);
      }

      const comments = (data || []).map(comment => this.transformCommentData(comment));

      return {
        comments,
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting post comments:', error);
      throw error;
    }
  }

  /**
   * Save a post
   */
  static async savePost(userId: string, postId: string): Promise<SavedPost> {
    try {
      const { data, error } = await supabase
        .from('saved_posts')
        .insert({
          user_id: userId,
          post_id: postId,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to save post: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error saving post:', error);
      throw error;
    }
  }

  /**
   * Unsave a post
   */
  static async unsavePost(userId: string, postId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('saved_posts')
        .delete()
        .eq('user_id', userId)
        .eq('post_id', postId);

      if (error) {
        throw new Error(`Failed to unsave post: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error unsaving post:', error);
      throw error;
    }
  }

  /**
   * Toggle save status for a post
   */
  static async toggleSave(userId: string, postId: string, currentlySaved: boolean): Promise<boolean> {
    if (currentlySaved) {
      await this.unsavePost(userId, postId);
      return false;
    } else {
      await this.savePost(userId, postId);
      return true;
    }
  }

  /**
   * Get user's saved posts
   */
  static async getUserSavedPosts(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ savedPosts: SavedPost[]; total: number }> {
    try {
      const { data, error, count } = await supabase
        .from('saved_posts')
        .select(`
          *,
          post:posts!saved_posts_post_id_fkey (
            *,
            author:users!posts_author_id_fkey (
              id,
              username,
              display_name,
              avatar_url,
              user_type,
              created_at,
              updated_at
            )
          )
        `, { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(`Failed to get saved posts: ${error.message}`);
      }

      return {
        savedPosts: data || [],
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting saved posts:', error);
      throw error;
    }
  }

  /**
   * Follow a user
   */
  static async followUser(followerId: string, followingId: string): Promise<Follow> {
    try {
      if (followerId === followingId) {
        throw new Error('Users cannot follow themselves');
      }

      const { data, error } = await supabase
        .from('follows')
        .insert({
          follower_id: followerId,
          following_id: followingId,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to follow user: ${error.message}`);
      }

      // Send notification to the followed user
      try {
        const { data: followerData } = await supabase
          .from('users')
          .select('username, display_name')
          .eq('id', followerId)
          .single();

        if (followerData) {
          await NotificationTriggerService.sendFollowNotification(
            followingId,
            followerId,
            followerData.display_name || followerData.username
          );
        }
      } catch (notificationError) {
        console.warn('Failed to send follow notification:', notificationError);
        // Don't fail the follow operation if notification fails
      }

      return data;
    } catch (error) {
      console.error('Error following user:', error);
      throw error;
    }
  }

  /**
   * Unfollow a user
   */
  static async unfollowUser(followerId: string, followingId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', followerId)
        .eq('following_id', followingId);

      if (error) {
        throw new Error(`Failed to unfollow user: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error unfollowing user:', error);
      throw error;
    }
  }

  /**
   * Toggle follow status for a user
   */
  static async toggleFollow(
    followerId: string,
    followingId: string,
    currentlyFollowing: boolean
  ): Promise<boolean> {
    if (currentlyFollowing) {
      await this.unfollowUser(followerId, followingId);
      return false;
    } else {
      await this.followUser(followerId, followingId);
      return true;
    }
  }

  /**
   * Get user's followers
   */
  static async getUserFollowers(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ followers: UserProfile[]; total: number }> {
    try {
      const { data, error, count } = await supabase
        .from('follows')
        .select(`
          *,
          follower:users!follows_follower_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type,
            created_at,
            updated_at
          )
        `, { count: 'exact' })
        .eq('following_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(`Failed to get followers: ${error.message}`);
      }

      const followers = (data || []).map(follow => ({
        ...follow.follower,
        follower_count: 0, // Will be populated separately if needed
        following_count: 0, // Will be populated separately if needed
        posts_count: 0, // Will be populated separately if needed
      }));

      return {
        followers,
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting followers:', error);
      throw error;
    }
  }

  /**
   * Get users that a user is following
   */
  static async getUserFollowing(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ following: UserProfile[]; total: number }> {
    try {
      const { data, error, count } = await supabase
        .from('follows')
        .select(`
          *,
          following:users!follows_following_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            user_type,
            created_at,
            updated_at
          )
        `, { count: 'exact' })
        .eq('follower_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(`Failed to get following: ${error.message}`);
      }

      const following = (data || []).map(follow => ({
        ...follow.following,
        follower_count: 0, // Will be populated separately if needed
        following_count: 0, // Will be populated separately if needed
        posts_count: 0, // Will be populated separately if needed
      }));

      return {
        following,
        total: count || 0,
      };
    } catch (error) {
      console.error('Error getting following:', error);
      throw error;
    }
  }

  /**
   * Get engagement stats for a post
   */
  static async getPostEngagementStats(postId: string): Promise<{
    like_count: number;
    comment_count: number;
  }> {
    try {
      const [likesResult, commentsResult] = await Promise.all([
        supabase.rpc('get_post_like_count', { post_uuid: postId }),
        supabase.rpc('get_post_comment_count', { post_uuid: postId }),
      ]);

      if (likesResult.error) {
        throw new Error(`Failed to get like count: ${likesResult.error.message}`);
      }

      if (commentsResult.error) {
        throw new Error(`Failed to get comment count: ${commentsResult.error.message}`);
      }

      return {
        like_count: likesResult.data || 0,
        comment_count: commentsResult.data || 0,
      };
    } catch (error) {
      console.error('Error getting engagement stats:', error);
      throw error;
    }
  }

  /**
   * Check user's interaction status with a post
   */
  static async getUserPostInteractions(
    userId: string,
    postId: string
  ): Promise<{
    is_liked: boolean;
    is_saved: boolean;
  }> {
    try {
      const [likedResult, savedResult] = await Promise.all([
        supabase.rpc('user_likes_post', { user_uuid: userId, post_uuid: postId }),
        supabase.rpc('user_saved_post', { user_uuid: userId, post_uuid: postId }),
      ]);

      if (likedResult.error) {
        throw new Error(`Failed to check like status: ${likedResult.error.message}`);
      }

      if (savedResult.error) {
        throw new Error(`Failed to check save status: ${savedResult.error.message}`);
      }

      return {
        is_liked: likedResult.data || false,
        is_saved: savedResult.data || false,
      };
    } catch (error) {
      console.error('Error getting user post interactions:', error);
      throw error;
    }
  }

  /**
   * Transform raw comment data to CommentWithAuthor interface
   */
  private static transformCommentData(data: any): CommentWithAuthor {
    return {
      id: data.id,
      user_id: data.user_id,
      post_id: data.post_id,
      content: data.content,
      created_at: data.created_at,
      author: {
        id: data.author.id,
        email: data.author.email || '',
        username: data.author.username,
        display_name: data.author.display_name,
        avatar_url: data.author.avatar_url,
        user_type: data.author.user_type,
        created_at: data.author.created_at,
        updated_at: data.author.updated_at,
        follower_count: 0, // Will be populated separately if needed
        following_count: 0, // Will be populated separately if needed
        posts_count: 0, // Will be populated separately if needed
      },
    };
  }
}

export default SocialService;