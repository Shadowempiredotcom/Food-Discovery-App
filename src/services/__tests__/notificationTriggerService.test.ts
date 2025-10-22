import { NotificationTriggerService } from '../notificationTriggerService';
import NotificationService from '../notificationService';
import { supabase } from '../supabase';

// Mock the dependencies
jest.mock('../notificationService');
jest.mock('../supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
    })),
  },
}));

const mockNotificationService = NotificationService as jest.Mocked<typeof NotificationService>;
const mockSupabase = supabase as any;

describe('NotificationTriggerService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('shouldSendNotification', () => {
    it('should return true when notification type is enabled and not in quiet hours', async () => {
      // Mock notification settings
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                likes: true,
                comments: true,
                follows: true,
                new_posts: true,
                quiet_hours_enabled: false,
              },
              error: null,
            }),
          }),
        }),
      });

      const result = await NotificationTriggerService.shouldSendNotification('user-id', 'likes');
      expect(result).toBe(true);
    });

    it('should return false when notification type is disabled', async () => {
      // Mock notification settings with likes disabled
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                likes: false,
                comments: true,
                follows: true,
                new_posts: true,
                quiet_hours_enabled: false,
              },
              error: null,
            }),
          }),
        }),
      });

      const result = await NotificationTriggerService.shouldSendNotification('user-id', 'likes');
      expect(result).toBe(false);
    });

    it('should return false during quiet hours', async () => {
      // Mock current time to be within quiet hours
      const mockDate = new Date('2023-01-01T23:00:00Z');
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate as any);

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                likes: true,
                comments: true,
                follows: true,
                new_posts: true,
                quiet_hours_enabled: true,
                quiet_hours_start: '22:00',
                quiet_hours_end: '08:00',
              },
              error: null,
            }),
          }),
        }),
      });

      const result = await NotificationTriggerService.shouldSendNotification('user-id', 'likes');
      expect(result).toBe(false);

      jest.restoreAllMocks();
    });
  });

  describe('sendLikeNotification', () => {
    it('should send notification when user preferences allow it', async () => {
      // Mock shouldSendNotification to return true
      jest.spyOn(NotificationTriggerService, 'shouldSendNotification').mockResolvedValue(true);
      
      // Mock createNotificationHistory
      jest.spyOn(NotificationTriggerService, 'createNotificationHistory').mockResolvedValue(true);
      
      // Mock NotificationService.sendLikeNotification
      mockNotificationService.sendLikeNotification.mockResolvedValue(true);

      const result = await NotificationTriggerService.sendLikeNotification(
        'post-author-id',
        'liker-id',
        'Liker Name',
        'post-id'
      );

      expect(result).toBe(true);
      expect(NotificationTriggerService.createNotificationHistory).toHaveBeenCalledWith(
        'post-author-id',
        'liker-id',
        'like',
        'New Like! ❤️',
        'Liker Name liked your food post',
        expect.any(Object),
        'post-id'
      );
      expect(mockNotificationService.sendLikeNotification).toHaveBeenCalledWith(
        'post-author-id',
        'liker-id',
        'Liker Name',
        'post-id'
      );
    });

    it('should not send notification when user preferences disallow it', async () => {
      // Mock shouldSendNotification to return false
      jest.spyOn(NotificationTriggerService, 'shouldSendNotification').mockResolvedValue(false);
      
      // Mock createNotificationHistory
      jest.spyOn(NotificationTriggerService, 'createNotificationHistory').mockResolvedValue(true);

      const result = await NotificationTriggerService.sendLikeNotification(
        'post-author-id',
        'liker-id',
        'Liker Name',
        'post-id'
      );

      expect(result).toBe(false);
      expect(NotificationTriggerService.createNotificationHistory).toHaveBeenCalled();
      expect(mockNotificationService.sendLikeNotification).not.toHaveBeenCalled();
    });
  });

  describe('sendCommentNotification', () => {
    it('should send notification with truncated comment text', async () => {
      jest.spyOn(NotificationTriggerService, 'shouldSendNotification').mockResolvedValue(true);
      jest.spyOn(NotificationTriggerService, 'createNotificationHistory').mockResolvedValue(true);
      mockNotificationService.sendCommentNotification.mockResolvedValue(true);

      const longComment = 'This is a very long comment that should be truncated when displayed in the notification';
      
      const result = await NotificationTriggerService.sendCommentNotification(
        'post-author-id',
        'commenter-id',
        'Commenter Name',
        'post-id',
        longComment
      );

      expect(result).toBe(true);
      expect(NotificationTriggerService.createNotificationHistory).toHaveBeenCalledWith(
        'post-author-id',
        'commenter-id',
        'comment',
        'New Comment! 💬',
        'Commenter Name: This is a very long comment that should be truncat...',
        expect.any(Object),
        'post-id'
      );
    });
  });

  describe('sendFollowNotification', () => {
    it('should send follow notification', async () => {
      jest.spyOn(NotificationTriggerService, 'shouldSendNotification').mockResolvedValue(true);
      jest.spyOn(NotificationTriggerService, 'createNotificationHistory').mockResolvedValue(true);
      mockNotificationService.sendFollowNotification.mockResolvedValue(true);

      const result = await NotificationTriggerService.sendFollowNotification(
        'followed-user-id',
        'follower-id',
        'Follower Name'
      );

      expect(result).toBe(true);
      expect(NotificationTriggerService.createNotificationHistory).toHaveBeenCalledWith(
        'followed-user-id',
        'follower-id',
        'follow',
        'New Follower! 👥',
        'Follower Name started following you',
        expect.any(Object)
      );
    });
  });

  describe('sendNewPostNotification', () => {
    it('should filter followers based on preferences and send notifications', async () => {
      // Mock shouldSendNotification to return true for first follower, false for second
      jest.spyOn(NotificationTriggerService, 'shouldSendNotification')
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);
      
      jest.spyOn(NotificationTriggerService, 'createNotificationHistory').mockResolvedValue(true);
      mockNotificationService.sendNewPostNotification.mockResolvedValue(true);

      const followerIds = ['follower-1', 'follower-2'];
      
      const result = await NotificationTriggerService.sendNewPostNotification(
        followerIds,
        'author-id',
        'Author Name',
        'post-id'
      );

      expect(result).toBe(true);
      expect(NotificationTriggerService.createNotificationHistory).toHaveBeenCalledTimes(2);
      expect(mockNotificationService.sendNewPostNotification).toHaveBeenCalledWith(
        ['follower-1'], // Only the first follower should receive the push notification
        'author-id',
        'Author Name',
        'post-id'
      );
    });

    it('should return true when no followers provided', async () => {
      const result = await NotificationTriggerService.sendNewPostNotification(
        [],
        'author-id',
        'Author Name',
        'post-id'
      );

      expect(result).toBe(true);
      expect(mockNotificationService.sendNewPostNotification).not.toHaveBeenCalled();
    });
  });
});