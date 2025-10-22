import { supabase } from './supabase';
import NotificationService from './notificationService';

export interface NotificationSettings {
  likes: boolean;
  comments: boolean;
  follows: boolean;
  new_posts: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
}

export class NotificationTriggerService {
  /**
   * Check if notifications should be sent based on user preferences and quiet hours
   */
  static async shouldSendNotification(
    userId: string,
    notificationType: 'likes' | 'comments' | 'follows' | 'new_posts'
  ): Promise<boolean> {
    try {
      const settings = await NotificationService.getNotificationSettings(userId);
      
      if (!settings || !settings[notificationType]) {
        return false;
      }

      // Check quiet hours
      if (settings.quiet_hours_enabled) {
        const now = new Date();
        const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
        
        const startTime = settings.quiet_hours_start;
        const endTime = settings.quiet_hours_end;
        
        // Handle quiet hours that span midnight
        if (startTime > endTime) {
          // Quiet hours span midnight (e.g., 22:00 to 08:00)
          if (currentTime >= startTime || currentTime <= endTime) {
            return false;
          }
        } else {
          // Quiet hours within same day (e.g., 13:00 to 17:00)
          if (currentTime >= startTime && currentTime <= endTime) {
            return false;
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error checking notification settings:', error);
      // Default to sending notifications if we can't check settings
      return true;
    }
  }

  /**
   * Send like notification with preference check
   */
  static async sendLikeNotification(
    postAuthorId: string,
    likerUserId: string,
    likerUserName: string,
    postId: string
  ): Promise<boolean> {
    const shouldSend = await this.shouldSendNotification(postAuthorId, 'likes');
    
    const title = 'New Like! ❤️';
    const body = `${likerUserName} liked your food post`;
    const data = {
      type: 'like',
      postId,
      userId: likerUserId,
      userName: likerUserName,
    };

    // Create notification history record
    await this.createNotificationHistory(
      postAuthorId,
      likerUserId,
      'like',
      title,
      body,
      data,
      postId
    );

    if (!shouldSend) {
      return false;
    }

    return NotificationService.sendLikeNotification(
      postAuthorId,
      likerUserId,
      likerUserName,
      postId
    );
  }

  /**
   * Send comment notification with preference check
   */
  static async sendCommentNotification(
    postAuthorId: string,
    commenterUserId: string,
    commenterUserName: string,
    postId: string,
    commentText: string
  ): Promise<boolean> {
    const shouldSend = await this.shouldSendNotification(postAuthorId, 'comments');
    
    const title = 'New Comment! 💬';
    const body = `${commenterUserName}: ${commentText.substring(0, 50)}${commentText.length > 50 ? '...' : ''}`;
    const data = {
      type: 'comment',
      postId,
      userId: commenterUserId,
      userName: commenterUserName,
      message: commentText,
    };

    // Create notification history record
    await this.createNotificationHistory(
      postAuthorId,
      commenterUserId,
      'comment',
      title,
      body,
      data,
      postId
    );

    if (!shouldSend) {
      return false;
    }

    return NotificationService.sendCommentNotification(
      postAuthorId,
      commenterUserId,
      commenterUserName,
      postId,
      commentText
    );
  }

  /**
   * Send follow notification with preference check
   */
  static async sendFollowNotification(
    followedUserId: string,
    followerUserId: string,
    followerUserName: string
  ): Promise<boolean> {
    const shouldSend = await this.shouldSendNotification(followedUserId, 'follows');
    
    const title = 'New Follower! 👥';
    const body = `${followerUserName} started following you`;
    const data = {
      type: 'follow',
      userId: followerUserId,
      userName: followerUserName,
    };

    // Create notification history record
    await this.createNotificationHistory(
      followedUserId,
      followerUserId,
      'follow',
      title,
      body,
      data
    );

    if (!shouldSend) {
      return false;
    }

    return NotificationService.sendFollowNotification(
      followedUserId,
      followerUserId,
      followerUserName
    );
  }

  /**
   * Send new post notification to followers with preference checks
   */
  static async sendNewPostNotification(
    followerIds: string[],
    authorUserId: string,
    authorUserName: string,
    postId: string
  ): Promise<boolean> {
    if (followerIds.length === 0) {
      return true;
    }

    const title = 'New Post! 🍽️';
    const body = `${authorUserName} shared a new food post`;
    const data = {
      type: 'new_post',
      postId,
      userId: authorUserId,
      userName: authorUserName,
    };

    // Filter followers based on their notification preferences and create history records
    const eligibleFollowers: string[] = [];
    
    for (const followerId of followerIds) {
      // Create notification history record for all followers
      await this.createNotificationHistory(
        followerId,
        authorUserId,
        'new_post',
        title,
        body,
        data,
        postId
      );

      const shouldSend = await this.shouldSendNotification(followerId, 'new_posts');
      if (shouldSend) {
        eligibleFollowers.push(followerId);
      }
    }

    if (eligibleFollowers.length === 0) {
      return true;
    }

    return NotificationService.sendNewPostNotification(
      eligibleFollowers,
      authorUserId,
      authorUserName,
      postId
    );
  }

  /**
   * Batch send notifications with rate limiting
   */
  static async batchSendNotifications(
    notifications: Array<{
      type: 'like' | 'comment' | 'follow' | 'new_post';
      recipientId: string;
      data: any;
    }>
  ): Promise<{ sent: number; skipped: number }> {
    let sent = 0;
    let skipped = 0;

    // Process notifications in batches to avoid overwhelming the system
    const batchSize = 10;
    for (let i = 0; i < notifications.length; i += batchSize) {
      const batch = notifications.slice(i, i + batchSize);
      
      const promises = batch.map(async (notification) => {
        try {
          let success = false;
          
          switch (notification.type) {
            case 'like':
              success = await this.sendLikeNotification(
                notification.recipientId,
                notification.data.likerUserId,
                notification.data.likerUserName,
                notification.data.postId
              );
              break;
            case 'comment':
              success = await this.sendCommentNotification(
                notification.recipientId,
                notification.data.commenterUserId,
                notification.data.commenterUserName,
                notification.data.postId,
                notification.data.commentText
              );
              break;
            case 'follow':
              success = await this.sendFollowNotification(
                notification.recipientId,
                notification.data.followerUserId,
                notification.data.followerUserName
              );
              break;
            case 'new_post':
              success = await this.sendNewPostNotification(
                [notification.recipientId],
                notification.data.authorUserId,
                notification.data.authorUserName,
                notification.data.postId
              );
              break;
          }
          
          return success ? 'sent' : 'skipped';
        } catch (error) {
          console.error('Error sending notification:', error);
          return 'skipped';
        }
      });

      const results = await Promise.all(promises);
      sent += results.filter(result => result === 'sent').length;
      skipped += results.filter(result => result === 'skipped').length;

      // Add a small delay between batches to avoid rate limiting
      if (i + batchSize < notifications.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return { sent, skipped };
  }

  /**
   * Create notification history record
   */
  static async createNotificationHistory(
    recipientUserId: string,
    senderUserId: string | null,
    type: 'like' | 'comment' | 'follow' | 'new_post',
    title: string,
    body: string,
    data?: any,
    postId?: string,
    commentId?: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notification_history')
        .insert({
          recipient_user_id: recipientUserId,
          sender_user_id: senderUserId,
          type,
          title,
          body,
          data: data || {},
          post_id: postId,
          comment_id: commentId,
          sent_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Error creating notification history:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error creating notification history:', error);
      return false;
    }
  }

  /**
   * Get notification history for a user
   */
  static async getNotificationHistory(
    userId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('notification_history')
        .select(`
          *,
          sender:users!notification_history_sender_user_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          ),
          post:posts!notification_history_post_id_fkey (
            id,
            image_url,
            caption
          )
        `)
        .eq('recipient_user_id', userId)
        .order('sent_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new Error(`Failed to get notification history: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error getting notification history:', error);
      return [];
    }
  }

  /**
   * Mark notifications as read
   */
  static async markNotificationsAsRead(
    userId: string,
    notificationIds?: string[]
  ): Promise<boolean> {
    try {
      let query = supabase
        .from('notification_history')
        .update({ read_at: new Date().toISOString() })
        .eq('recipient_user_id', userId)
        .is('read_at', null);

      if (notificationIds && notificationIds.length > 0) {
        query = query.in('id', notificationIds);
      }

      const { error } = await query;

      if (error) {
        throw new Error(`Failed to mark notifications as read: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      return false;
    }
  }

  /**
   * Get unread notification count
   */
  static async getUnreadNotificationCount(userId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('notification_history')
        .select('*', { count: 'exact', head: true })
        .eq('recipient_user_id', userId)
        .is('read_at', null);

      if (error) {
        throw new Error(`Failed to get unread count: ${error.message}`);
      }

      return count || 0;
    } catch (error) {
      console.error('Error getting unread notification count:', error);
      return 0;
    }
  }
}

export default NotificationTriggerService;