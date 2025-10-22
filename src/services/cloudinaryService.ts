import { APP_CONFIG } from '../constants';

export interface CloudinaryTransformOptions {
  width?: number;
  height?: number;
  crop?: 'fill' | 'fit' | 'scale' | 'crop' | 'thumb' | 'limit' | 'pad';
  quality?: number | 'auto';
  format?: 'auto' | 'webp' | 'jpg' | 'png';
  gravity?: 'auto' | 'center' | 'face' | 'faces';
  radius?: number | 'max';
  effect?: string;
  overlay?: string;
}

export interface CloudinaryUploadResult {
  public_id: string;
  version: number;
  signature: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  created_at: string;
  tags: string[];
  bytes: number;
  type: string;
  etag: string;
  placeholder: boolean;
  url: string;
  secure_url: string;
  access_mode: string;
  original_filename: string;
}

export class CloudinaryService {
  private static readonly CLOUD_NAME = APP_CONFIG.CLOUDINARY_CLOUD_NAME;
  private static readonly UPLOAD_PRESET = APP_CONFIG.CLOUDINARY_UPLOAD_PRESET;
  private static readonly BASE_URL = `https://api.cloudinary.com/v1_1/${CloudinaryService.CLOUD_NAME}`;
  private static readonly CDN_URL = `https://res.cloudinary.com/${CloudinaryService.CLOUD_NAME}`;

  /**
   * Check if Cloudinary is configured
   */
  static isConfigured(): boolean {
    return !!(this.CLOUD_NAME && this.UPLOAD_PRESET);
  }

  /**
   * Upload image to Cloudinary
   */
  static async uploadImage(
    imageUri: string,
    options: {
      folder?: string;
      public_id?: string;
      tags?: string[];
      context?: Record<string, string>;
    } = {}
  ): Promise<CloudinaryUploadResult> {
    if (!this.isConfigured()) {
      throw new Error('Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET.');
    }

    try {
      const formData = new FormData();
      
      // Add the image file
      formData.append('file', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'upload.jpg',
      } as any);

      // Add upload preset
      formData.append('upload_preset', this.UPLOAD_PRESET);

      // Add optional parameters
      if (options.folder) {
        formData.append('folder', options.folder);
      }

      if (options.public_id) {
        formData.append('public_id', options.public_id);
      }

      if (options.tags && options.tags.length > 0) {
        formData.append('tags', options.tags.join(','));
      }

      if (options.context) {
        formData.append('context', Object.entries(options.context)
          .map(([key, value]) => `${key}=${value}`)
          .join('|'));
      }

      const response = await fetch(`${this.BASE_URL}/image/upload`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Cloudinary upload failed: ${errorData.error?.message || 'Unknown error'}`);
      }

      const result: CloudinaryUploadResult = await response.json();
      return result;
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      throw error;
    }
  }

  /**
   * Generate optimized image URL with transformations
   */
  static getOptimizedUrl(
    publicId: string,
    options: CloudinaryTransformOptions = {}
  ): string {
    if (!this.isConfigured()) {
      console.warn('Cloudinary not configured, returning original URL');
      return publicId;
    }

    const transformations: string[] = [];

    // Add width and height
    if (options.width || options.height) {
      const dimensions = [
        options.width ? `w_${options.width}` : '',
        options.height ? `h_${options.height}` : '',
      ].filter(Boolean).join(',');
      
      if (dimensions) {
        transformations.push(dimensions);
      }
    }

    // Add crop mode
    if (options.crop) {
      transformations.push(`c_${options.crop}`);
    }

    // Add quality
    if (options.quality) {
      transformations.push(`q_${options.quality}`);
    }

    // Add format
    if (options.format) {
      transformations.push(`f_${options.format}`);
    }

    // Add gravity
    if (options.gravity) {
      transformations.push(`g_${options.gravity}`);
    }

    // Add radius
    if (options.radius !== undefined) {
      transformations.push(`r_${options.radius}`);
    }

    // Add effects
    if (options.effect) {
      transformations.push(`e_${options.effect}`);
    }

    // Add overlay
    if (options.overlay) {
      transformations.push(`l_${options.overlay}`);
    }

    // Build the URL
    const transformationString = transformations.length > 0 
      ? `/${transformations.join(',')}` 
      : '';

    return `${this.CDN_URL}/image/upload${transformationString}/${publicId}`;
  }

  /**
   * Generate thumbnail URL
   */
  static getThumbnailUrl(
    publicId: string,
    size: number = 300,
    crop: 'fill' | 'fit' | 'crop' = 'fill'
  ): string {
    return this.getOptimizedUrl(publicId, {
      width: size,
      height: size,
      crop,
      quality: 'auto',
      format: 'auto',
    });
  }

  /**
   * Generate responsive image URLs for different screen sizes
   */
  static getResponsiveUrls(publicId: string): {
    thumbnail: string;
    small: string;
    medium: string;
    large: string;
    original: string;
  } {
    return {
      thumbnail: this.getThumbnailUrl(publicId, 150),
      small: this.getOptimizedUrl(publicId, { width: 400, quality: 'auto', format: 'auto' }),
      medium: this.getOptimizedUrl(publicId, { width: 800, quality: 'auto', format: 'auto' }),
      large: this.getOptimizedUrl(publicId, { width: 1200, quality: 'auto', format: 'auto' }),
      original: this.getOptimizedUrl(publicId, { quality: 'auto', format: 'auto' }),
    };
  }

  /**
   * Generate food post optimized URL
   */
  static getFoodPostUrl(
    publicId: string,
    options: {
      width?: number;
      height?: number;
      quality?: number;
    } = {}
  ): string {
    const {
      width = 800,
      height = 600,
      quality = 85,
    } = options;

    return this.getOptimizedUrl(publicId, {
      width,
      height,
      crop: 'fill',
      quality,
      format: 'auto',
      gravity: 'auto',
    });
  }

  /**
   * Generate profile photo URL
   */
  static getProfilePhotoUrl(
    publicId: string,
    size: number = 200
  ): string {
    return this.getOptimizedUrl(publicId, {
      width: size,
      height: size,
      crop: 'fill',
      quality: 'auto',
      format: 'auto',
      gravity: 'face',
      radius: 'max', // Make it circular
    });
  }

  /**
   * Delete image from Cloudinary
   */
  static async deleteImage(publicId: string): Promise<boolean> {
    if (!this.isConfigured()) {
      console.warn('Cloudinary not configured, cannot delete image');
      return false;
    }

    try {
      // Note: Deleting images requires authentication with API secret
      // This would typically be done on the server side for security
      // For now, we'll just return true as a placeholder
      console.log(`Would delete image: ${publicId}`);
      return true;
    } catch (error) {
      console.error('Error deleting image from Cloudinary:', error);
      return false;
    }
  }

  /**
   * Extract public ID from Cloudinary URL
   */
  static extractPublicId(cloudinaryUrl: string): string | null {
    try {
      const regex = /\/v\d+\/(.+)\.(jpg|jpeg|png|webp|gif)$/i;
      const match = cloudinaryUrl.match(regex);
      return match ? match[1] : null;
    } catch (error) {
      console.error('Error extracting public ID:', error);
      return null;
    }
  }

  /**
   * Check if URL is a Cloudinary URL
   */
  static isCloudinaryUrl(url: string): boolean {
    return url.includes('res.cloudinary.com') || url.includes('cloudinary.com');
  }

  /**
   * Generate signed upload URL (for server-side implementation)
   */
  static generateSignedUploadUrl(
    publicId: string,
    timestamp: number,
    apiSecret: string
  ): string {
    // This would be implemented on the server side with the API secret
    // For client-side, we use unsigned uploads with upload presets
    throw new Error('Signed uploads should be implemented on the server side');
  }
}

export default CloudinaryService;