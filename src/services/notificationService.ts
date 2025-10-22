import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from './supabase';

export interface NotificationData {
  type: 'like' | 'comment' | 'follow' | 'new_post';
  postId?: string;
  userId?: string;
  userName?: string;
  userAvatar?: string;
  message?: string;
}

export interface PushNotificationToken {
  id?: string;
  user_id: string;
  token: string;
  platform: 'ios' | 'android' | 'web';
  device_id?: string;
  created_at?: string;
  updated_at?: string;
  is_active: boolean;
}

export interface SendNotificationRequest {
  to: string | string[]; // User ID(s) to send notification to
  title: string;
  body: string;
  data?: NotificationData;
  sound?: string;
  badge?: number;
}

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export class NotificationService {
  private static readonly NOTIFICATION_CHANNEL_ID = 'foodloop-notifications';

  /**
   * Initialize notification service
   */
  static async initialize(): Promise<void> {
    try {
      // Create notification channel for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(this.NOTIFICATION_CHANNEL_ID, {
          name: 'FoodLoop Notifications',
          description: 'Notifications for likes, comments, follows, and new posts',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF6B35', // FoodLoop primary color
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        });
      }

      console.log('Notification service initialized successfully');
    } catch (error) {
      console.error('Error initializing notification service:', error);
      throw error;
    }
  }

  /**
   * Request notification permissions
   */
  static async requestPermissions(): Promise<boolean> {
    try {
      if (!Device.isDevice) {
        console.warn('Push notifications only work on physical devices');
        return false;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }

  /**
   * Get push notification token
   */
  static async getPushToken(): Promise<string | null> {
    try {
      if (!Device.isDevice) {
        console.warn('Push notifications only work on physical devices');
        return null;
      }

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return null;
      }

      const token = await Notifications.getExpoPushTokenAsync({
        projectId: process.env.EXPO_PUBLIC_PROJECT_ID || 'your-expo-project-id',
      });

      return token.data;
    } catch (error) {
      console.error('Error getting push token:', error);
      return null;
    }
  }

  /**
   * Register device token for a user
   */
  static async registerDeviceToken(userId: string): Promise<boolean> {
    try {
      const token = await this.getPushToken();
      if (!token) {
        return false;
      }

      const platform = Platform.OS as 'ios' | 'android';
      const deviceId = Device.osInternalBuildId || Device.modelId || 'unknown';

      // Check if token already exists for this user and device
      const { data: existingToken } = await supabase
        .from('push_tokens')
        .select('*')
        .eq('user_id', userId)
        .eq('token', token)
        .single();

      if (existingToken) {
        // Update existing token to active
        const { error } = await supabase
          .from('push_tokens')
          .update({
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingToken.id);

        if (error) {
          throw new Error(`Failed to update push token: ${error.message}`);
        }
      } else {
        // Deactivate old tokens for this user and device
        await supabase
          .from('push_tokens')
          .update({ is_active: false })
          .eq('user_id', userId)
          .eq('device_id', deviceId);

        // Insert new token
        const { error } = await supabase
          .from('push_tokens')
          .insert({
            user_id: userId,
            token,
            platform,
            device_id: deviceId,
            is_active: true,
          });

        if (error) {
          throw new Error(`Failed to register push token: ${error.message}`);
        }
      }

      console.log('Device token registered successfully');
      return true;
    } catch (error) {
      console.error('Error registering device token:', error);
      return false;
    }
  }

  /**
   * Unregister device token for a user
   */
  static async unregisterDeviceToken(userId: string): Promise<boolean> {
    try {
      const token = await this.getPushToken();
      if (!token) {
        return false;
      }

      const { error } = await supabase
        .from('push_tokens')
        .update({ is_active: false })
        .eq('user_id', userId)
        .eq('token', token);

      if (error) {
        throw new Error(`Failed to unregister push token: ${error.message}`);
      }

      console.log('Device token unregistered successfully');
      return true;
    } catch (error) {
      console.error('Error unregistering device token:', error);
      return false;
    }
  }

  /**
   * Get active tokens for a user
   */
  static async getUserTokens(userId: string): Promise<PushNotificationToken[]> {
    try {
      const { data, error } = await supabase
        .from('push_tokens')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) {
        throw new Error(`Failed to get user tokens: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error getting user tokens:', error);
      return [];
    }
  }

  /**
   * Send notification to specific users
   */
  static async sendNotification(request: SendNotificationRequest): Promise<boolean> {
    try {
      const userIds = Array.isArray(request.to) ? request.to : [request.to];
      
      // Get all active tokens for the target users
      const { data: tokens, error } = await supabase
        .from('push_tokens')
        .select('token')
        .in('user_id', userIds)
        .eq('is_active', true);

      if (error) {
        throw new Error(`Failed to get push tokens: ${error.message}`);
      }

      if (!tokens || tokens.length === 0) {
        console.warn('No active push tokens found for users:', userIds);
        return false;
      }

      // Prepare notification messages
      const messages = tokens.map(tokenRecord => ({
        to: tokenRecord.token,
        sound: request.sound || 'default',
        title: request.title,
        body: request.body,
        data: request.data || {},
        badge: request.badge,
        channelId: this.NOTIFICATION_CHANNEL_ID,
      }));

      // Send notifications using Expo's push notification service
      const chunks = this.chunkArray(messages, 100); // Expo allows max 100 notifications per request
      
      for (const chunk of chunks) {
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(chunk),
        });

        if (!response.ok) {
          throw new Error(`Failed to send notifications: ${response.statusText}`);
        }

        const result = await response.json();
        console.log('Notification sent successfully:', result);
      }

      return true;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  /**
   * Send like notification
   */
  static async sendLikeNotification(
    postAuthorId: string,
    likerUserId: string,
    likerUserName: string,
    postId: string
  ): Promise<boolean> {
    return this.sendNotification({
      to: postAuthorId,
      title: 'New Like! ❤️',
      body: `${likerUserName} liked your food post`,
      data: {
        type: 'like',
        postId,
        userId: likerUserId,
        userName: likerUserName,
      },
    });
  }

  /**
   * Send comment notification
   */
  static async sendCommentNotification(
    postAuthorId: string,
    commenterUserId: string,
    commenterUserName: string,
    postId: string,
    commentText: string
  ): Promise<boolean> {
    return this.sendNotification({
      to: postAuthorId,
      title: 'New Comment! 💬',
      body: `${commenterUserName}: ${commentText.substring(0, 50)}${commentText.length > 50 ? '...' : ''}`,
      data: {
        type: 'comment',
        postId,
        userId: commenterUserId,
        userName: commenterUserName,
        message: commentText,
      },
    });
  }

  /**
   * Send follow notification
   */
  static async sendFollowNotification(
    followedUserId: string,
    followerUserId: string,
    followerUserName: string
  ): Promise<boolean> {
    return this.sendNotification({
      to: followedUserId,
      title: 'New Follower! 👥',
      body: `${followerUserName} started following you`,
      data: {
        type: 'follow',
        userId: followerUserId,
        userName: followerUserName,
      },
    });
  }

  /**
   * Send new post notification to followers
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

    return this.sendNotification({
      to: followerIds,
      title: 'New Post! 🍽️',
      body: `${authorUserName} shared a new food post`,
      data: {
        type: 'new_post',
        postId,
        userId: authorUserId,
        userName: authorUserName,
      },
    });
  }

  /**
   * Handle received notification
   */
  static async handleNotificationReceived(notification: Notifications.Notification): Promise<void> {
    try {
      const data = notification.request.content.data as NotificationData;
      
      console.log('Notification received:', {
        title: notification.request.content.title,
        body: notification.request.content.body,
        data,
      });

      // You can add custom handling logic here based on notification type
      switch (data.type) {
        case 'like':
        case 'comment':
          // Could navigate to post detail screen
          break;
        case 'follow':
          // Could navigate to user profile
          break;
        case 'new_post':
          // Could refresh feed or navigate to post
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('Error handling notification:', error);
    }
  }

  /**
   * Handle notification tap
   */
  static async handleNotificationResponse(response: Notifications.NotificationResponse): Promise<void> {
    try {
      const data = response.notification.request.content.data as NotificationData;
      
      console.log('Notification tapped:', {
        title: response.notification.request.content.title,
        body: response.notification.request.content.body,
        data,
      });

      // Handle navigation based on notification type
      // This would typically use your navigation service
      switch (data.type) {
        case 'like':
        case 'comment':
          if (data.postId) {
            // Navigate to post detail
            console.log('Navigate to post:', data.postId);
          }
          break;
        case 'follow':
          if (data.userId) {
            // Navigate to user profile
            console.log('Navigate to user profile:', data.userId);
          }
          break;
        case 'new_post':
          if (data.postId) {
            // Navigate to post or refresh feed
            console.log('Navigate to new post:', data.postId);
          }
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('Error handling notification response:', error);
    }
  }

  /**
   * Clear all notifications
   */
  static async clearAllNotifications(): Promise<void> {
    try {
      await Notifications.dismissAllNotificationsAsync();
      console.log('All notifications cleared');
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  }

  /**
   * Set notification badge count
   */
  static async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.error('Error setting badge count:', error);
    }
  }

  /**
   * Get notification settings for user
   */
  static async getNotificationSettings(userId: string): Promise<any> {
    try {
      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') { // Not found error
        throw new Error(`Failed to get notification settings: ${error.message}`);
      }

      // Return default settings if none exist
      return data || {
        likes: true,
        comments: true,
        follows: true,
        new_posts: true,
        quiet_hours_enabled: false,
        quiet_hours_start: '22:00',
        quiet_hours_end: '08:00',
      };
    } catch (error) {
      console.error('Error getting notification settings:', error);
      return null;
    }
  }

  /**
   * Update notification settings for user
   */
  static async updateNotificationSettings(userId: string, settings: any): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notification_settings')
        .upsert({
          user_id: userId,
          ...settings,
          updated_at: new Date().toISOString(),
        });

      if (error) {
        throw new Error(`Failed to update notification settings: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error updating notification settings:', error);
      return false;
    }
  }

  /**
   * Utility function to chunk array
   */
  private static chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

export default NotificationService;