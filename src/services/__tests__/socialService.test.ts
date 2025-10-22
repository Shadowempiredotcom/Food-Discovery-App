import { SocialService } from '../socialService';
import { supabase } from '../supabase';

// Mock Supabase
jest.mock('../supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          order: jest.fn(() => ({
            range: jest.fn(),
          })),
          single: jest.fn(),
        })),
      })),
      update: jest.fn(() => ({
        eq: jest.fn(() => ({
          select: jest.fn(() => ({
            single: jest.fn(),
          })),
        })),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(),
      })),
    })),
    rpc: jest.fn(),
  },
}));

describe('SocialService', () => {
  const mockUserId = 'test-user-id';
  const mockPostId = 'test-post-id';
  const mockCommentId = 'test-comment-id';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('likePost', () => {
    it('should like a post successfully', async () => {
      const mockLike = {
        id: 'like-id',
        user_id: mockUserId,
        post_id: mockPostId,
        created_at: '2023-01-01T00:00:00Z',
      };

      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: mockLike, error: null }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      const result = await SocialService.likePost(mockUserId, mockPostId);

      expect(mockInsert).toHaveBeenCalledWith({
        user_id: mockUserId,
        post_id: mockPostId,
      });
      expect(result).toEqual(mockLike);
    });

    it('should handle like error', async () => {
      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ 
            data: null, 
            error: { message: 'Duplicate like' } 
          }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      await expect(
        SocialService.likePost(mockUserId, mockPostId)
      ).rejects.toThrow('Failed to like post: Duplicate like');
    });
  });

  describe('unlikePost', () => {
    it('should unlike a post successfully', async () => {
      const mockSupabaseChain = {
        eq: jest.fn(() => ({
          eq: jest.fn().mockResolvedValue({ error: null }),
        })),
      };

      const mockDelete = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ delete: mockDelete });

      const result = await SocialService.unlikePost(mockUserId, mockPostId);

      expect(result).toBe(true);
    });
  });

  describe('toggleLike', () => {
    it('should unlike when currently liked', async () => {
      const mockSupabaseChain = {
        eq: jest.fn(() => ({
          eq: jest.fn().mockResolvedValue({ error: null }),
        })),
      };

      const mockDelete = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ delete: mockDelete });

      const result = await SocialService.toggleLike(mockUserId, mockPostId, true);

      expect(result).toBe(false);
    });

    it('should like when not currently liked', async () => {
      const mockLike = {
        id: 'like-id',
        user_id: mockUserId,
        post_id: mockPostId,
        created_at: '2023-01-01T00:00:00Z',
      };

      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: mockLike, error: null }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      const result = await SocialService.toggleLike(mockUserId, mockPostId, false);

      expect(result).toBe(true);
    });
  });

  describe('createComment', () => {
    it('should create a comment successfully', async () => {
      const commentData = {
        post_id: mockPostId,
        content: 'Great food!',
      };

      const mockComment = {
        id: mockCommentId,
        user_id: mockUserId,
        post_id: mockPostId,
        content: 'Great food!',
        created_at: '2023-01-01T00:00:00Z',
        author: {
          id: mockUserId,
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          user_type: 'regular',
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
        },
      };

      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: mockComment, error: null }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      const result = await SocialService.createComment(mockUserId, commentData);

      expect(mockInsert).toHaveBeenCalledWith({
        user_id: mockUserId,
        post_id: commentData.post_id,
        content: commentData.content,
      });
      expect(result.content).toBe(commentData.content);
    });

    it('should trim comment content', async () => {
      const commentData = {
        post_id: mockPostId,
        content: '  Great food!  ',
      };

      const mockComment = {
        id: mockCommentId,
        user_id: mockUserId,
        post_id: mockPostId,
        content: 'Great food!',
        created_at: '2023-01-01T00:00:00Z',
        author: {
          id: mockUserId,
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          user_type: 'regular',
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
        },
      };

      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: mockComment, error: null }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      await SocialService.createComment(mockUserId, commentData);

      expect(mockInsert).toHaveBeenCalledWith({
        user_id: mockUserId,
        post_id: commentData.post_id,
        content: 'Great food!', // Should be trimmed
      });
    });
  });

  describe('followUser', () => {
    it('should follow a user successfully', async () => {
      const followingId = 'other-user-id';
      const mockFollow = {
        id: 'follow-id',
        follower_id: mockUserId,
        following_id: followingId,
        created_at: '2023-01-01T00:00:00Z',
      };

      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: mockFollow, error: null }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      const result = await SocialService.followUser(mockUserId, followingId);

      expect(mockInsert).toHaveBeenCalledWith({
        follower_id: mockUserId,
        following_id: followingId,
      });
      expect(result).toEqual(mockFollow);
    });

    it('should prevent self-following', async () => {
      await expect(
        SocialService.followUser(mockUserId, mockUserId)
      ).rejects.toThrow('Users cannot follow themselves');
    });
  });

  describe('toggleFollow', () => {
    it('should unfollow when currently following', async () => {
      const followingId = 'other-user-id';
      const mockSupabaseChain = {
        eq: jest.fn(() => ({
          eq: jest.fn().mockResolvedValue({ error: null }),
        })),
      };

      const mockDelete = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ delete: mockDelete });

      const result = await SocialService.toggleFollow(mockUserId, followingId, true);

      expect(result).toBe(false);
    });

    it('should follow when not currently following', async () => {
      const followingId = 'other-user-id';
      const mockFollow = {
        id: 'follow-id',
        follower_id: mockUserId,
        following_id: followingId,
        created_at: '2023-01-01T00:00:00Z',
      };

      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: mockFollow, error: null }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      const result = await SocialService.toggleFollow(mockUserId, followingId, false);

      expect(result).toBe(true);
    });
  });

  describe('getPostEngagementStats', () => {
    it('should get engagement stats successfully', async () => {
      (supabase.rpc as jest.Mock)
        .mockResolvedValueOnce({ data: 5, error: null }) // like count
        .mockResolvedValueOnce({ data: 3, error: null }); // comment count

      const result = await SocialService.getPostEngagementStats(mockPostId);

      expect(result).toEqual({
        like_count: 5,
        comment_count: 3,
      });
    });

    it('should handle RPC errors', async () => {
      (supabase.rpc as jest.Mock)
        .mockResolvedValueOnce({ data: null, error: { message: 'RPC error' } });

      await expect(
        SocialService.getPostEngagementStats(mockPostId)
      ).rejects.toThrow('Failed to get like count: RPC error');
    });
  });
});