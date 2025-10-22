import { PostService } from '../postService';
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
  },
}));

describe('PostService', () => {
  const mockUserId = 'test-user-id';
  const mockPostId = 'test-post-id';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createPost', () => {
    it('should create a post successfully', async () => {
      const mockPostData = {
        image_url: 'https://example.com/image.jpg',
        caption: 'Delicious food!',
        location_tag: {
          latitude: 40.7128,
          longitude: -74.0060,
          address: 'New York, NY',
          venue_name: 'Test Restaurant',
        },
      };

      const mockResponse = {
        id: mockPostId,
        author_id: mockUserId,
        image_url: mockPostData.image_url,
        caption: mockPostData.caption,
        latitude: mockPostData.location_tag.latitude,
        longitude: mockPostData.location_tag.longitude,
        location_address: mockPostData.location_tag.address,
        venue_name: mockPostData.location_tag.venue_name,
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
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
          single: jest.fn().mockResolvedValue({ data: mockResponse, error: null }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      const result = await PostService.createPost(mockUserId, mockPostData);

      expect(mockInsert).toHaveBeenCalledWith({
        author_id: mockUserId,
        image_url: mockPostData.image_url,
        caption: mockPostData.caption,
        latitude: mockPostData.location_tag.latitude,
        longitude: mockPostData.location_tag.longitude,
        location_address: mockPostData.location_tag.address,
        venue_name: mockPostData.location_tag.venue_name,
        cloudinary_public_id: undefined,
        cloudinary_url: undefined,
      });

      expect(result).toMatchObject({
        id: mockPostId,
        author_id: mockUserId,
        image_url: mockPostData.image_url,
        caption: mockPostData.caption,
        location_tag: mockPostData.location_tag,
      });
    });

    it('should handle creation error', async () => {
      const mockPostData = {
        image_url: 'https://example.com/image.jpg',
        caption: 'Test post',
      };

      const mockSupabaseChain = {
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ 
            data: null, 
            error: { message: 'Database error' } 
          }),
        })),
      };

      const mockInsert = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ insert: mockInsert });

      await expect(
        PostService.createPost(mockUserId, mockPostData)
      ).rejects.toThrow('Failed to create post: Database error');
    });
  });

  describe('getPostById', () => {
    it('should get a post by ID successfully', async () => {
      const mockResponse = {
        id: mockPostId,
        author_id: mockUserId,
        image_url: 'https://example.com/image.jpg',
        caption: 'Test post',
        latitude: null,
        longitude: null,
        location_address: null,
        venue_name: null,
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        author: {
          id: mockUserId,
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          user_type: 'regular',
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
        },
        like_count: [],
        comment_count: [],
      };

      const mockSupabaseChain = {
        eq: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: mockResponse, error: null }),
        })),
      };

      const mockSelect = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ select: mockSelect });

      const result = await PostService.getPostById(mockPostId);

      expect(result).toMatchObject({
        id: mockPostId,
        author_id: mockUserId,
        image_url: 'https://example.com/image.jpg',
        caption: 'Test post',
        location_tag: undefined,
      });
    });

    it('should return null for non-existent post', async () => {
      const mockSupabaseChain = {
        eq: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ 
            data: null, 
            error: { code: 'PGRST116' } 
          }),
        })),
      };

      const mockSelect = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ select: mockSelect });

      const result = await PostService.getPostById('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('updatePost', () => {
    it('should update a post successfully', async () => {
      const updateData = {
        caption: 'Updated caption',
        location_tag: {
          latitude: 40.7128,
          longitude: -74.0060,
          address: 'New York, NY',
        },
      };

      const mockResponse = {
        id: mockPostId,
        author_id: mockUserId,
        image_url: 'https://example.com/image.jpg',
        caption: updateData.caption,
        latitude: updateData.location_tag.latitude,
        longitude: updateData.location_tag.longitude,
        location_address: updateData.location_tag.address,
        venue_name: undefined,
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T01:00:00Z',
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
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            select: jest.fn(() => ({
              single: jest.fn().mockResolvedValue({ data: mockResponse, error: null }),
            })),
          })),
        })),
      };

      const mockUpdate = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ update: mockUpdate });

      const result = await PostService.updatePost(mockPostId, mockUserId, updateData);

      expect(result.caption).toBe(updateData.caption);
      expect(result.location_tag).toEqual(updateData.location_tag);
    });
  });

  describe('deletePost', () => {
    it('should delete a post successfully', async () => {
      const mockSupabaseChain = {
        eq: jest.fn(() => ({
          eq: jest.fn().mockResolvedValue({ error: null }),
        })),
      };

      const mockDelete = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ delete: mockDelete });

      const result = await PostService.deletePost(mockPostId, mockUserId);

      expect(result).toBe(true);
    });

    it('should handle deletion error', async () => {
      const mockSupabaseChain = {
        eq: jest.fn(() => ({
          eq: jest.fn().mockResolvedValue({ error: { message: 'Delete failed' } }),
        })),
      };

      const mockDelete = jest.fn(() => mockSupabaseChain);
      (supabase.from as jest.Mock).mockReturnValue({ delete: mockDelete });

      await expect(
        PostService.deletePost(mockPostId, mockUserId)
      ).rejects.toThrow('Failed to delete post: Delete failed');
    });
  });

  describe('transformPostData', () => {
    it('should transform data with location', () => {
      const mockData = {
        id: mockPostId,
        author_id: mockUserId,
        image_url: 'https://example.com/image.jpg',
        caption: 'Test post',
        latitude: 40.7128,
        longitude: -74.0060,
        location_address: 'New York, NY',
        venue_name: 'Test Restaurant',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        author: {
          id: mockUserId,
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          user_type: 'regular',
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
        },
        like_count: [],
        comment_count: [],
      };

      // Access the private method through any
      const result = (PostService as any).transformPostData(mockData);

      expect(result.location_tag).toEqual({
        latitude: 40.7128,
        longitude: -74.0060,
        address: 'New York, NY',
        venue_name: 'Test Restaurant',
      });
    });

    it('should transform data without location', () => {
      const mockData = {
        id: mockPostId,
        author_id: mockUserId,
        image_url: 'https://example.com/image.jpg',
        caption: 'Test post',
        latitude: null,
        longitude: null,
        location_address: null,
        venue_name: null,
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        author: {
          id: mockUserId,
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          user_type: 'regular',
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
        },
        like_count: [],
        comment_count: [],
      };

      // Access the private method through any
      const result = (PostService as any).transformPostData(mockData);

      expect(result.location_tag).toBeUndefined();
    });
  });
});