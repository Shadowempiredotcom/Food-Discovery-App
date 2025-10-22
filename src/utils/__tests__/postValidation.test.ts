import { PostValidation } from '../postValidation';
import { FEED_CONFIG } from '../../constants';

describe('PostValidation', () => {
  const validImageResult = {
    url: 'test-path',
    path: 'test-path',
    publicUrl: 'https://example.com/image.jpg',
  };

  const validLocationTag = {
    latitude: 40.7128,
    longitude: -74.0060,
    address: 'New York, NY',
  };

  describe('validatePost', () => {
    it('should validate a complete valid post', () => {
      const postData = {
        imageResult: validImageResult,
        caption: 'Delicious food!',
        locationTag: validLocationTag,
        includeLocation: true,
      };

      const result = PostValidation.validatePost(postData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should require an image', () => {
      const postData = {
        imageResult: null,
        caption: 'Test caption',
        locationTag: null,
        includeLocation: false,
      };

      const result = PostValidation.validatePost(postData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('A photo is required for your post');
    });

    it('should validate caption length', () => {
      const longCaption = 'a'.repeat(FEED_CONFIG.MAX_CAPTION_LENGTH + 1);
      const postData = {
        imageResult: validImageResult,
        caption: longCaption,
        locationTag: null,
        includeLocation: false,
      };

      const result = PostValidation.validatePost(postData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(`Caption must be ${FEED_CONFIG.MAX_CAPTION_LENGTH} characters or less`);
    });

    it('should warn about missing location when location is enabled', () => {
      const postData = {
        imageResult: validImageResult,
        caption: 'Test caption',
        locationTag: null,
        includeLocation: true,
      };

      const result = PostValidation.validatePost(postData);

      expect(result.warnings).toContain('Location is enabled but no location data is available');
    });
  });

  describe('isValidLatitude', () => {
    it('should validate correct latitude values', () => {
      expect(PostValidation.isValidLatitude(0)).toBe(true);
      expect(PostValidation.isValidLatitude(90)).toBe(true);
      expect(PostValidation.isValidLatitude(-90)).toBe(true);
      expect(PostValidation.isValidLatitude(45.5)).toBe(true);
    });

    it('should reject invalid latitude values', () => {
      expect(PostValidation.isValidLatitude(91)).toBe(false);
      expect(PostValidation.isValidLatitude(-91)).toBe(false);
      expect(PostValidation.isValidLatitude(NaN)).toBe(false);
    });
  });

  describe('isValidLongitude', () => {
    it('should validate correct longitude values', () => {
      expect(PostValidation.isValidLongitude(0)).toBe(true);
      expect(PostValidation.isValidLongitude(180)).toBe(true);
      expect(PostValidation.isValidLongitude(-180)).toBe(true);
      expect(PostValidation.isValidLongitude(123.456)).toBe(true);
    });

    it('should reject invalid longitude values', () => {
      expect(PostValidation.isValidLongitude(181)).toBe(false);
      expect(PostValidation.isValidLongitude(-181)).toBe(false);
      expect(PostValidation.isValidLongitude(NaN)).toBe(false);
    });
  });

  describe('sanitizeCaption', () => {
    it('should trim whitespace', () => {
      const result = PostValidation.sanitizeCaption('  test caption  ');
      expect(result).toBe('test caption');
    });

    it('should replace multiple spaces with single space', () => {
      const result = PostValidation.sanitizeCaption('test    multiple   spaces');
      expect(result).toBe('test multiple spaces');
    });

    it('should truncate to max length', () => {
      const longText = 'a'.repeat(FEED_CONFIG.MAX_CAPTION_LENGTH + 10);
      const result = PostValidation.sanitizeCaption(longText);
      expect(result.length).toBe(FEED_CONFIG.MAX_CAPTION_LENGTH);
    });
  });

  describe('hasMinimumContent', () => {
    it('should return true when image is present', () => {
      const postData = {
        imageResult: validImageResult,
        caption: '',
        locationTag: null,
        includeLocation: false,
      };

      expect(PostValidation.hasMinimumContent(postData)).toBe(true);
    });

    it('should return false when no image is present', () => {
      const postData = {
        imageResult: null,
        caption: 'Test caption',
        locationTag: validLocationTag,
        includeLocation: true,
      };

      expect(PostValidation.hasMinimumContent(postData)).toBe(false);
    });
  });

  describe('estimateVisibility', () => {
    it('should indicate both feeds when location is included', () => {
      const postData = {
        imageResult: validImageResult,
        caption: 'Test',
        locationTag: validLocationTag,
        includeLocation: true,
      };

      const result = PostValidation.estimateVisibility(postData);

      expect(result.nearbyFeed).toBe(true);
      expect(result.discoveryFeed).toBe(true);
      expect(result.description).toContain('both nearby and discovery');
    });

    it('should indicate only discovery feed when no location', () => {
      const postData = {
        imageResult: validImageResult,
        caption: 'Test',
        locationTag: null,
        includeLocation: false,
      };

      const result = PostValidation.estimateVisibility(postData);

      expect(result.nearbyFeed).toBe(false);
      expect(result.discoveryFeed).toBe(true);
      expect(result.description).toContain('only in discovery');
    });
  });

  describe('validateVendorPost', () => {
    it('should require location for vendor posts', () => {
      const postData = {
        imageResult: validImageResult,
        caption: 'Vendor post',
        locationTag: null,
        includeLocation: false,
      };

      const result = PostValidation.validateVendorPost(postData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Vendor posts must include location information');
    });

    it('should pass validation for complete vendor post', () => {
      const postData = {
        imageResult: validImageResult,
        caption: 'Fresh pizza available now!',
        locationTag: validLocationTag,
        includeLocation: true,
      };

      const result = PostValidation.validateVendorPost(postData);

      expect(result.isValid).toBe(true);
    });
  });
});