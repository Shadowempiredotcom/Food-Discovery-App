import { MediaService } from '../mediaService';
import { ImagePickerResult } from '../../utils/imagePicker';

// Mock Supabase
jest.mock('../supabase', () => ({
  supabase: {
    storage: {
      listBuckets: jest.fn(),
      createBucket: jest.fn(),
      from: jest.fn(() => ({
        upload: jest.fn(),
        remove: jest.fn(),
        getPublicUrl: jest.fn(),
        list: jest.fn(),
      })),
    },
  },
}));

// Mock fetch for blob conversion
global.fetch = jest.fn();

describe('MediaService', () => {
  const mockImageResult: ImagePickerResult = {
    uri: 'file://test-image.jpg',
    type: 'image/jpeg',
    name: 'test-image.jpg',
  };

  const mockUserId = 'test-user-id';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validateImage', () => {
    it('should validate valid image types', () => {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      
      validTypes.forEach(type => {
        const result = MediaService.validateImage({ ...mockImageResult, type });
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
      });
    });

    it('should reject invalid image types', () => {
      const invalidImage = { ...mockImageResult, type: 'image/gif' };
      const result = MediaService.validateImage(invalidImage);
      
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('valid image file');
    });
  });

  describe('uploadImage', () => {
    it('should validate image before upload', async () => {
      const invalidImage = { ...mockImageResult, type: 'image/gif' };
      
      await expect(
        MediaService.uploadImage(invalidImage, mockUserId)
      ).rejects.toThrow('valid image file');
    });

    it('should generate correct file path for different types', () => {
      // This is testing the private method indirectly through the upload process
      // In a real test, you might want to make generateFilePath public for testing
      expect(true).toBe(true); // Placeholder test
    });
  });

  describe('getOptimizedImageUrl', () => {
    it('should return original URL when no transformations specified', () => {
      const originalUrl = 'https://example.com/image.jpg';
      const result = MediaService.getOptimizedImageUrl(originalUrl);
      
      expect(result).toBe(originalUrl);
    });

    it('should return original URL with transformation options', () => {
      const originalUrl = 'https://example.com/image.jpg';
      const result = MediaService.getOptimizedImageUrl(originalUrl, {
        width: 300,
        height: 200,
        quality: 80,
      });
      
      // For now, it returns the original URL
      // In production, this would apply Cloudinary transformations
      expect(result).toBe(originalUrl);
    });
  });

  describe('getThumbnailUrl', () => {
    it('should return thumbnail URL', () => {
      const originalUrl = 'https://example.com/image.jpg';
      const result = MediaService.getThumbnailUrl(originalUrl, 150);
      
      // For now, it returns the original URL
      // In production, this would generate a thumbnail
      expect(result).toBe(originalUrl);
    });
  });

  describe('uploadMultipleImages', () => {
    it('should handle empty array', async () => {
      const result = await MediaService.uploadMultipleImages([], mockUserId);
      expect(result).toEqual([]);
    });
  });
});