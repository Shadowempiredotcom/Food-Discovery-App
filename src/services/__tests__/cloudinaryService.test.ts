import { CloudinaryService } from '../cloudinaryService';
import { APP_CONFIG } from '../../constants';

// Mock the constants
jest.mock('../../constants', () => ({
  APP_CONFIG: {
    CLOUDINARY_CLOUD_NAME: 'test-cloud',
    CLOUDINARY_UPLOAD_PRESET: 'test-preset',
  },
}));

// Mock fetch
global.fetch = jest.fn();

describe('CloudinaryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('isConfigured', () => {
    it('should return true when cloud name and upload preset are set', () => {
      expect(CloudinaryService.isConfigured()).toBe(true);
    });
  });

  describe('getOptimizedUrl', () => {
    const publicId = 'test/image';

    it('should generate URL with width and height', () => {
      const url = CloudinaryService.getOptimizedUrl(publicId, {
        width: 300,
        height: 200,
      });

      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_300,h_200/test/image');
    });

    it('should generate URL with crop mode', () => {
      const url = CloudinaryService.getOptimizedUrl(publicId, {
        width: 300,
        height: 200,
        crop: 'fill',
      });

      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_300,h_200,c_fill/test/image');
    });

    it('should generate URL with quality', () => {
      const url = CloudinaryService.getOptimizedUrl(publicId, {
        quality: 80,
      });

      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/q_80/test/image');
    });

    it('should generate URL with format', () => {
      const url = CloudinaryService.getOptimizedUrl(publicId, {
        format: 'webp',
      });

      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/f_webp/test/image');
    });

    it('should generate URL with multiple transformations', () => {
      const url = CloudinaryService.getOptimizedUrl(publicId, {
        width: 300,
        height: 200,
        crop: 'fill',
        quality: 'auto',
        format: 'auto',
        gravity: 'face',
      });

      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_300,h_200,c_fill,q_auto,f_auto,g_face/test/image');
    });

    it('should return original public ID when no transformations', () => {
      const url = CloudinaryService.getOptimizedUrl(publicId);
      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/test/image');
    });
  });

  describe('getThumbnailUrl', () => {
    it('should generate thumbnail URL with default size', () => {
      const url = CloudinaryService.getThumbnailUrl('test/image');
      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_300,h_300,c_fill,q_auto,f_auto/test/image');
    });

    it('should generate thumbnail URL with custom size', () => {
      const url = CloudinaryService.getThumbnailUrl('test/image', 150);
      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_150,h_150,c_fill,q_auto,f_auto/test/image');
    });
  });

  describe('getFoodPostUrl', () => {
    it('should generate food post URL with default options', () => {
      const url = CloudinaryService.getFoodPostUrl('test/image');
      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_800,h_600,c_fill,q_85,f_auto,g_auto/test/image');
    });

    it('should generate food post URL with custom options', () => {
      const url = CloudinaryService.getFoodPostUrl('test/image', {
        width: 400,
        height: 300,
        quality: 90,
      });
      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_400,h_300,c_fill,q_90,f_auto,g_auto/test/image');
    });
  });

  describe('getProfilePhotoUrl', () => {
    it('should generate profile photo URL with default size', () => {
      const url = CloudinaryService.getProfilePhotoUrl('test/image');
      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_200,h_200,c_fill,q_auto,f_auto,g_face,r_max/test/image');
    });

    it('should generate profile photo URL with custom size', () => {
      const url = CloudinaryService.getProfilePhotoUrl('test/image', 100);
      expect(url).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_100,h_100,c_fill,q_auto,f_auto,g_face,r_max/test/image');
    });
  });

  describe('getResponsiveUrls', () => {
    it('should generate responsive URLs', () => {
      const urls = CloudinaryService.getResponsiveUrls('test/image');
      
      expect(urls.thumbnail).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_150,h_150,c_fill,q_auto,f_auto/test/image');
      expect(urls.small).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_400,q_auto,f_auto/test/image');
      expect(urls.medium).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_800,q_auto,f_auto/test/image');
      expect(urls.large).toBe('https://res.cloudinary.com/test-cloud/image/upload/w_1200,q_auto,f_auto/test/image');
      expect(urls.original).toBe('https://res.cloudinary.com/test-cloud/image/upload/q_auto,f_auto/test/image');
    });
  });

  describe('extractPublicId', () => {
    it('should extract public ID from Cloudinary URL', () => {
      const url = 'https://res.cloudinary.com/test-cloud/image/upload/v1234567890/test/image.jpg';
      const publicId = CloudinaryService.extractPublicId(url);
      expect(publicId).toBe('test/image');
    });

    it('should return null for invalid URL', () => {
      const url = 'https://example.com/image.jpg';
      const publicId = CloudinaryService.extractPublicId(url);
      expect(publicId).toBeNull();
    });
  });

  describe('isCloudinaryUrl', () => {
    it('should return true for Cloudinary URLs', () => {
      const url = 'https://res.cloudinary.com/test-cloud/image/upload/test/image.jpg';
      expect(CloudinaryService.isCloudinaryUrl(url)).toBe(true);
    });

    it('should return false for non-Cloudinary URLs', () => {
      const url = 'https://example.com/image.jpg';
      expect(CloudinaryService.isCloudinaryUrl(url)).toBe(false);
    });
  });

  describe('uploadImage', () => {
    it('should throw error when not configured', async () => {
      // Mock isConfigured to return false
      jest.spyOn(CloudinaryService, 'isConfigured').mockReturnValue(false);

      await expect(
        CloudinaryService.uploadImage('file://test.jpg')
      ).rejects.toThrow('Cloudinary is not configured');
    });

    it('should upload image successfully', async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({
          public_id: 'test/image',
          secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/test/image.jpg',
          width: 800,
          height: 600,
        }),
      };

      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await CloudinaryService.uploadImage('file://test.jpg', {
        folder: 'test',
        tags: ['food'],
      });

      expect(result.public_id).toBe('test/image');
      expect(result.secure_url).toBe('https://res.cloudinary.com/test-cloud/image/upload/test/image.jpg');
    });

    it('should handle upload error', async () => {
      const mockResponse = {
        ok: false,
        json: jest.fn().mockResolvedValue({
          error: { message: 'Upload failed' },
        }),
      };

      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      await expect(
        CloudinaryService.uploadImage('file://test.jpg')
      ).rejects.toThrow('Cloudinary upload failed: Upload failed');
    });
  });
});