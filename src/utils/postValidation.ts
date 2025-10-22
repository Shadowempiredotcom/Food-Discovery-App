import { FEED_CONFIG } from '../constants';
import { LocationTag } from '../types';
import { ImageUploadResult } from '../services/mediaService';

export interface PostValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PostData {
  imageResult: ImageUploadResult | null;
  caption: string;
  locationTag: LocationTag | null;
  includeLocation: boolean;
}

export class PostValidation {
  /**
   * Validate post data before submission
   */
  static validatePost(data: PostData): PostValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required image validation
    if (!data.imageResult) {
      errors.push('A photo is required for your post');
    }

    // Caption validation
    if (data.caption.length > FEED_CONFIG.MAX_CAPTION_LENGTH) {
      errors.push(`Caption must be ${FEED_CONFIG.MAX_CAPTION_LENGTH} characters or less`);
    }

    // Caption warnings
    if (data.caption.length > FEED_CONFIG.MAX_CAPTION_LENGTH * 0.9) {
      warnings.push('Caption is getting close to the character limit');
    }

    // Location validation
    if (data.includeLocation && !data.locationTag) {
      warnings.push('Location is enabled but no location data is available');
    }

    // Location coordinate validation
    if (data.locationTag) {
      if (!this.isValidLatitude(data.locationTag.latitude)) {
        errors.push('Invalid latitude coordinate');
      }
      
      if (!this.isValidLongitude(data.locationTag.longitude)) {
        errors.push('Invalid longitude coordinate');
      }
    }

    // Image validation
    if (data.imageResult) {
      const imageValidation = this.validateImage(data.imageResult);
      errors.push(...imageValidation.errors);
      warnings.push(...imageValidation.warnings);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate image data
   */
  static validateImage(imageResult: ImageUploadResult): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if image URL is valid
    if (!imageResult.publicUrl || !this.isValidUrl(imageResult.publicUrl)) {
      errors.push('Invalid image URL');
    }

    // Check if image path exists
    if (!imageResult.path) {
      warnings.push('Image path is missing - this may affect image management');
    }

    return { errors, warnings };
  }

  /**
   * Validate latitude coordinate
   */
  static isValidLatitude(lat: number): boolean {
    return typeof lat === 'number' && lat >= -90 && lat <= 90;
  }

  /**
   * Validate longitude coordinate
   */
  static isValidLongitude(lng: number): boolean {
    return typeof lng === 'number' && lng >= -180 && lng <= 180;
  }

  /**
   * Validate URL format
   */
  static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Sanitize caption text
   */
  static sanitizeCaption(caption: string): string {
    return caption
      .trim()
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .substring(0, FEED_CONFIG.MAX_CAPTION_LENGTH);
  }

  /**
   * Check if post has minimum required content
   */
  static hasMinimumContent(data: PostData): boolean {
    return data.imageResult !== null;
  }

  /**
   * Get post content summary for confirmation
   */
  static getPostSummary(data: PostData): string {
    const parts: string[] = [];
    
    if (data.imageResult) {
      parts.push('📸 Photo');
    }
    
    if (data.caption.trim()) {
      parts.push(`💬 Caption (${data.caption.length} chars)`);
    }
    
    if (data.includeLocation && data.locationTag) {
      parts.push('📍 Location');
    }
    
    return parts.join(' • ') || 'Empty post';
  }

  /**
   * Estimate post visibility based on location settings
   */
  static estimateVisibility(data: PostData): {
    nearbyFeed: boolean;
    discoveryFeed: boolean;
    description: string;
  } {
    const hasLocation = data.includeLocation && data.locationTag;
    
    return {
      nearbyFeed: hasLocation,
      discoveryFeed: true, // All posts appear in discovery feed
      description: hasLocation
        ? 'Will appear in both nearby and discovery feeds'
        : 'Will appear only in discovery feed',
    };
  }

  /**
   * Check for potential content issues
   */
  static checkContentIssues(data: PostData): string[] {
    const issues: string[] = [];
    
    // Check for very short captions that might not be descriptive
    if (data.caption.trim() && data.caption.trim().length < 10) {
      issues.push('Caption is very short - consider adding more description');
    }
    
    // Check for all caps caption
    if (data.caption.trim() && data.caption === data.caption.toUpperCase() && data.caption.length > 20) {
      issues.push('Caption is in all caps - consider using normal case');
    }
    
    // Check for location without caption
    if (data.includeLocation && !data.caption.trim()) {
      issues.push('Consider adding a caption to help others discover your location');
    }
    
    return issues;
  }

  /**
   * Validate post for specific requirements (e.g., vendor posts)
   */
  static validateVendorPost(data: PostData): PostValidationResult {
    const baseValidation = this.validatePost(data);
    const errors = [...baseValidation.errors];
    const warnings = [...baseValidation.warnings];
    
    // Vendor-specific validations
    if (!data.includeLocation || !data.locationTag) {
      errors.push('Vendor posts must include location information');
    }
    
    if (!data.caption.trim()) {
      warnings.push('Consider adding a caption to describe your food offering');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

export default PostValidation;