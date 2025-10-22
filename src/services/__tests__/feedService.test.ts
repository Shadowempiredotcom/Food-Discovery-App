import { FeedService } from '../feedService';
import { supabase } from '../supabase';

// Mock Supabase
jest.mock('../supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        gte: jest.fn(() => ({
          order: jest.fn(() => ({
            limit: jest.fn(),
          })),
        })),
      })),
    })),
    rpc: jest.fn(),
  },
}));

// Mock PostService
jest.mock('../postService', () => ({
  PostService: {
    transformPostData: jest.fn((data) => ({
      id: data.id,
      author_id: data.author_id,
      image_url: data.image_url,
      caption: data.caption,
      created_at: data.created_at,
      like_count: data.like_count || 0,
      comment_count: data.comment_count || 0,
      is_liked: data.is_liked || false,
      is_saved: data.is_saved || false,
      author: data.author,
      location_tag: data.latitude && data.longitude ? {
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.location_address,
        venue_name: data.venue_name,
      } : undefined,
    })),
  },
}));

// Mock FeedCacheService
jest.mock('../feedCacheService', () => ({
  FeedCacheService: {
    getCachedNearbyFeed: jest.fn(),
    cacheNearbyFeed: jest.fn(),
    getCachedDiscoveryFeed: jest.fn(),
    cacheDiscoveryFeed: jest.fn(),
    getCachedTrendingPosts: jest.fn(),
    cacheTrendingPosts: jest.fn(),
  },
}));

describe('FeedService', () => {
  const mockLocation = {
    latitude: 40.7128,
    longitude: -74.0060,
  };

  const mockPost = {
    id: 'test-post-id',
    author_id: 'test-author-id',
    image_url: 'https://example.com/image.jpg',
    caption: 'Test post',
    created_at: '2023-01-01T00:00:00Z',
    latitude: 40.7128,
    longitude: -74.0060,
    location_address: 'New York, NY',
    venue_name: 'Test Restaurant',
    author: {
      id: 'test-author-id',
      username: 'testuser',
      display_name: 'Test User',
      user_type: 'regular',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateNearbyFeed', () => {
    it('should throw error when location is not provided', async () => {
      const request = {
        user_id: 'test-user-id',
      };

      await expect(
        FeedService.generateNearbyFeed(request as any)
      ).rejects.toThrow('Location is required for nearby feed');
    });

    it('should generate nearby feed successfully', async () => {
      const mockRpcResponse = {
        data: [mockPost],
        error: null,
      };

      (supabase.rpc as jest.Mock).mockResolvedValue(mockRpcResponse);

      const request = {
        user_id: 'test-user-id',
        location: mockLocation,
        limit: 10,
        offset: 0,
        filter: 'all' as const,
      };

      const result = await FeedService.generateNearbyFeed(request, false); // Disable cache for test

      expect(supabase.rpc).toHaveBeenCalledWith('posts_within_radius', {
        lat: mockLocation.latitude,
        lng: mockLocation.longitude,
        radius_km: 5, // Default radius
      });

      expect(result.posts).toHaveLength(1);
      expect(result.has_more).toBe(false);
      expect(result.algorithm_info).toBeDefined();
    });

    it('should apply content filter correctly', async () => {
      const vendorPost = { ...mockPost, author: { ...mockPost.author, user_type: 'vendor' } };
      const regularPost = { ...mockPost, author: { ...mockPost.author, user_type: 'regular' } };

      const mockRpcResponse = {
        data: [vendorPost, regularPost],
        error: null,
      };

      (supabase.rpc as jest.Mock).mockResolvedValue(mockRpcResponse);

      // Test vendor filter
      const vendorRequest = {
        user_id: 'test-user-id',
        location: mockLocation,
        filter: 'vendors' as const,
      };

      const vendorResult = await FeedService.generateNearbyFeed(vendorRequest, false);
      expect(vendorResult.posts).toHaveLength(1);
      expect(vendorResult.posts[0].author.user_type).toBe('vendor');

      // Test foodies filter
      const foodiesRequest = {
        user_id: 'test-user-id',
        location: mockLocation,
        filter: 'foodies' as const,
      };

      const foodiesResult = await FeedService.generateNearbyFeed(foodiesRequest, false);
      expect(foodiesResult.posts).toHaveLength(1);
      expect(foodiesResult.posts[0].author.user_type).toBe('regular');
    });
  });

  describe('generateDiscoveryFeed', () => {
    it('should generate discovery feed successfully', async () => {
      const mockQueryResponse = {
        data: [mockPost],
        error: null,
      };

      const mockQuery = {
        gte: jest.fn(() => ({
          order: jest.fn(() => ({
            limit: jest.fn().mockResolvedValue(mockQueryResponse),
          })),
        })),
      };

      const mockSelect = jest.fn(() => mockQuery);
      (supabase.from as jest.Mock).mockReturnValue({ select: mockSelect });

      const request = {
        user_id: 'test-user-id',
        limit: 10,
        offset: 0,
        filter: 'all' as const,
      };

      const result = await FeedService.generateDiscoveryFeed(request, false); // Disable cache for test

      expect(result.posts).toHaveLength(1);
      expect(result.has_more).toBe(false);
      expect(result.algorithm_info).toBeDefined();
    });
  });

  describe('getTrendingPosts', () => {
    it('should get trending posts successfully', async () => {
      const mockQueryResponse = {
        data: [{ ...mockPost, like_count: 10, comment_count: 5 }],
        error: null,
      };

      const mockQuery = {
        gte: jest.fn(() => ({
          order: jest.fn().mockResolvedValue(mockQueryResponse),
        })),
      };

      const mockSelect = jest.fn(() => mockQuery);
      (supabase.from as jest.Mock).mockReturnValue({ select: mockSelect });

      const result = await FeedService.getTrendingPosts(
        mockLocation,
        5,
        10,
        'test-user-id',
        false // Disable cache for test
      );

      expect(result).toHaveLength(1);
      expect(result[0].trending_score).toBeGreaterThan(0);
    });

    it('should filter by location when provided', async () => {
      const nearbyPost = { ...mockPost, latitude: 40.7128, longitude: -74.0060 };
      const farPost = { ...mockPost, id: 'far-post', latitude: 50.0, longitude: 0.0 };

      const mockQueryResponse = {
        data: [nearbyPost, farPost],
        error: null,
      };

      const mockQuery = {
        gte: jest.fn(() => ({
          order: jest.fn().mockResolvedValue(mockQueryResponse),
        })),
      };

      const mockSelect = jest.fn(() => mockQuery);
      (supabase.from as jest.Mock).mockReturnValue({ select: mockSelect });

      const result = await FeedService.getTrendingPosts(
        mockLocation,
        5, // 5km radius
        10,
        'test-user-id',
        false
      );

      // Should only include nearby post
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('test-post-id');
    });
  });

  describe('calculateDistance', () => {
    it('should calculate distance correctly', () => {
      // Test distance calculation using the private method through reflection
      const distance = (FeedService as any).calculateDistance(
        40.7128, -74.0060, // New York
        34.0522, -118.2437  // Los Angeles
      );

      // Distance between NYC and LA is approximately 3944 km
      expect(distance).toBeGreaterThan(3900);
      expect(distance).toBeLessThan(4000);
    });

    it('should return 0 for same coordinates', () => {
      const distance = (FeedService as any).calculateDistance(
        40.7128, -74.0060,
        40.7128, -74.0060
      );

      expect(distance).toBe(0);
    });
  });

  describe('calculateTrendingScore', () => {
    it('should calculate trending score correctly', () => {
      const recentPost = {
        ...mockPost,
        like_count: 10,
        comment_count: 5,
        created_at: new Date().toISOString(), // Very recent
      };

      const score = (FeedService as any).calculateTrendingScore(recentPost);
      expect(score).toBeGreaterThan(0);

      const oldPost = {
        ...mockPost,
        like_count: 10,
        comment_count: 5,
        created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 24 hours ago
      };

      const oldScore = (FeedService as any).calculateTrendingScore(oldPost);
      expect(oldScore).toBeLessThan(score); // Recent posts should score higher
    });
  });
});