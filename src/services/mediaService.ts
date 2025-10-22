import { supabase } from './supabase';
import { ImagePickerResult } from '../utils/imagePicker';
import { CloudinaryService } from './cloudinaryService';

export interface ImageUploadResult {
  url: string;
  path: string;
  publicUrl: string;
  cloudinaryPublicId?: string;
  cloudinaryUrl?: string;
}

export interface ImageCompressionOptions {
  quality: number;
  maxWidth?: number;
  maxHeight?: number;
}

export class MediaService {
  private static readonly BUCKET_NAME = 'food-images';
  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  private static readonly ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  /**
   * Initialize media service and ensure bucket exists
   */
  static async initialize(): Promise<void> {
    try {
      // Check if bucket exists, create if it doesn't
      const { data: buckets, error: listError } = await supabase.storage.listBuckets();
      
      if (listError) {
        console.error('Error listing buckets:', listError);
        return;
      }

      const bucketExists = buckets?.some(bucket => bucket.name === this.BUCKET_NAME);
      
      if (!bucketExists) {
        const { error: createError } = await supabase.storage.createBucket(this.BUCKET_NAME, {
          public: true,
          allowedMimeTypes: this.ALLOWED_TYPES,
          fileSizeLimit: this.MAX_FILE_SIZE,
        });

        if (createError) {
          console.error('Error creating bucket:', createError);
        }
      }
    } catch (error) {
      console.error('Error initializing media service:', error);
    }
  }

  /**
   * Validate image before upload
   */
  static validateImage(imageResult: ImagePickerResult): { isValid: boolean; error?: string } {
    // Check file type
    if (!this.ALLOWED_TYPES.includes(imageResult.type.toLowerCase())) {
      return {
        isValid: false,
        error: 'Please select a valid image file (JPEG, PNG, or WebP)',
      };
    }

    return { isValid: true };
  }

  /**
   * Generate unique file path for upload
   */
  private static generateFilePath(userId: string, type: 'post' | 'profile' | 'vendor'): string {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    return `${type}/${userId}/${timestamp}_${randomId}.jpg`;
  }

  /**
   * Convert image URI to blob for upload
   */
  private static async uriToBlob(uri: string): Promise<Blob> {
    const response = await fetch(uri);
    const blob = await response.blob();
    return blob;
  }

  /**
   * Compress image if needed
   */
  private static async compressImage(
    uri: string, 
    options: ImageCompressionOptions = { quality: 0.8 }
  ): Promise<string> {
    // For now, return the original URI
    // In a production app, you might want to use a library like expo-image-manipulator
    // to compress images on the client side before upload
    return uri;
  }

  /**
   * Upload image to Supabase Storage and optionally to Cloudinary
   */
  static async uploadImage(
    imageResult: ImagePickerResult,
    userId: string,
    type: 'post' | 'profile' | 'vendor' = 'post',
    compressionOptions?: ImageCompressionOptions
  ): Promise<ImageUploadResult> {
    try {
      // Validate image
      const validation = this.validateImage(imageResult);
      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      // Compress image if options provided
      let imageUri = imageResult.uri;
      if (compressionOptions) {
        imageUri = await this.compressImage(imageUri, compressionOptions);
      }

      // Convert URI to blob
      const blob = await this.uriToBlob(imageUri);

      // Generate file path
      const filePath = this.generateFilePath(userId, type);

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, blob, {
          contentType: imageResult.type,
          upsert: false,
        });

      if (error) {
        throw new Error(`Upload failed: ${error.message}`);
      }

      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath);

      let cloudinaryPublicId: string | undefined;
      let cloudinaryUrl: string | undefined;

      // Upload to Cloudinary if configured
      if (CloudinaryService.isConfigured()) {
        try {
          const cloudinaryResult = await CloudinaryService.uploadImage(imageUri, {
            folder: `foodloop/${type}`,
            public_id: `${userId}_${Date.now()}`,
            tags: [type, userId],
            context: {
              user_id: userId,
              upload_type: type,
            },
          });

          cloudinaryPublicId = cloudinaryResult.public_id;
          cloudinaryUrl = cloudinaryResult.secure_url;
        } catch (cloudinaryError) {
          console.warn('Cloudinary upload failed, continuing with Supabase only:', cloudinaryError);
        }
      }

      return {
        url: data.path,
        path: filePath,
        publicUrl: publicUrlData.publicUrl,
        cloudinaryPublicId,
        cloudinaryUrl,
      };
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  }

  /**
   * Delete image from storage
   */
  static async deleteImage(filePath: string): Promise<boolean> {
    try {
      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([filePath]);

      if (error) {
        console.error('Error deleting image:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error deleting image:', error);
      return false;
    }
  }

  /**
   * Get optimized image URL with transformations
   */
  static getOptimizedImageUrl(
    publicUrl: string,
    options: {
      width?: number;
      height?: number;
      quality?: number;
      format?: 'webp' | 'jpeg' | 'png';
      cloudinaryPublicId?: string;
    } = {}
  ): string {
    // If we have a Cloudinary public ID and Cloudinary is configured, use it
    if (options.cloudinaryPublicId && CloudinaryService.isConfigured()) {
      return CloudinaryService.getOptimizedUrl(options.cloudinaryPublicId, {
        width: options.width,
        height: options.height,
        quality: options.quality || 'auto',
        format: options.format || 'auto',
        crop: 'fill',
      });
    }

    // If it's already a Cloudinary URL, try to extract public ID and optimize
    if (CloudinaryService.isCloudinaryUrl(publicUrl)) {
      const publicId = CloudinaryService.extractPublicId(publicUrl);
      if (publicId) {
        return CloudinaryService.getOptimizedUrl(publicId, {
          width: options.width,
          height: options.height,
          quality: options.quality || 'auto',
          format: options.format || 'auto',
          crop: 'fill',
        });
      }
    }

    // Fallback to original URL
    return publicUrl;
  }

  /**
   * Upload multiple images (for future use with multiple photo posts)
   */
  static async uploadMultipleImages(
    images: ImagePickerResult[],
    userId: string,
    type: 'post' | 'profile' | 'vendor' = 'post'
  ): Promise<ImageUploadResult[]> {
    const uploadPromises = images.map(image => 
      this.uploadImage(image, userId, type)
    );

    try {
      const results = await Promise.all(uploadPromises);
      return results;
    } catch (error) {
      console.error('Error uploading multiple images:', error);
      throw error;
    }
  }

  /**
   * Get image metadata
   */
  static async getImageMetadata(filePath: string): Promise<any> {
    try {
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .list(filePath.split('/').slice(0, -1).join('/'), {
          search: filePath.split('/').pop(),
        });

      if (error || !data || data.length === 0) {
        return null;
      }

      return data[0];
    } catch (error) {
      console.error('Error getting image metadata:', error);
      return null;
    }
  }

  /**
   * Check if image exists in storage
   */
  static async imageExists(filePath: string): Promise<boolean> {
    try {
      const metadata = await this.getImageMetadata(filePath);
      return metadata !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate thumbnail URL
   */
  static getThumbnailUrl(
    publicUrl: string, 
    size: number = 150,
    cloudinaryPublicId?: string
  ): string {
    // If we have a Cloudinary public ID and Cloudinary is configured, use it
    if (cloudinaryPublicId && CloudinaryService.isConfigured()) {
      return CloudinaryService.getThumbnailUrl(cloudinaryPublicId, size);
    }

    // If it's already a Cloudinary URL, try to extract public ID and generate thumbnail
    if (CloudinaryService.isCloudinaryUrl(publicUrl)) {
      const publicId = CloudinaryService.extractPublicId(publicUrl);
      if (publicId) {
        return CloudinaryService.getThumbnailUrl(publicId, size);
      }
    }

    // Fallback to original URL
    return publicUrl;
  }

  /**
   * Get image dimensions from URL
   */
  static async getImageDimensions(imageUrl: string): Promise<{ width: number; height: number } | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };
      img.onerror = () => {
        resolve(null);
      };
      img.src = imageUrl;
    });
  }
}

export default MediaService;  /**

   * Get food post optimized URL
   */
  static getFoodPostUrl(
    publicUrl: string,
    options: {
      width?: number;
      height?: number;
      quality?: number;
      cloudinaryPublicId?: string;
    } = {}
  ): string {
    const { width = 800, height = 600, quality = 85, cloudinaryPublicId } = options;

    if (cloudinaryPublicId && CloudinaryService.isConfigured()) {
      return CloudinaryService.getFoodPostUrl(cloudinaryPublicId, { width, height, quality });
    }

    if (CloudinaryService.isCloudinaryUrl(publicUrl)) {
      const publicId = CloudinaryService.extractPublicId(publicUrl);
      if (publicId) {
        return CloudinaryService.getFoodPostUrl(publicId, { width, height, quality });
      }
    }

    return publicUrl;
  }

  /**
   * Get profile photo optimized URL
   */
  static getProfilePhotoUrl(
    publicUrl: string,
    size: number = 200,
    cloudinaryPublicId?: string
  ): string {
    if (cloudinaryPublicId && CloudinaryService.isConfigured()) {
      return CloudinaryService.getProfilePhotoUrl(cloudinaryPublicId, size);
    }

    if (CloudinaryService.isCloudinaryUrl(publicUrl)) {
      const publicId = CloudinaryService.extractPublicId(publicUrl);
      if (publicId) {
        return CloudinaryService.getProfilePhotoUrl(publicId, size);
      }
    }

    return publicUrl;
  }

  /**
   * Get responsive image URLs for different screen sizes
   */
  static getResponsiveUrls(
    publicUrl: string,
    cloudinaryPublicId?: string
  ): {
    thumbnail: string;
    small: string;
    medium: string;
    large: string;
    original: string;
  } {
    if (cloudinaryPublicId && CloudinaryService.isConfigured()) {
      return CloudinaryService.getResponsiveUrls(cloudinaryPublicId);
    }

    if (CloudinaryService.isCloudinaryUrl(publicUrl)) {
      const publicId = CloudinaryService.extractPublicId(publicUrl);
      if (publicId) {
        return CloudinaryService.getResponsiveUrls(publicId);
      }
    }

    // Fallback to original URL for all sizes
    return {
      thumbnail: publicUrl,
      small: publicUrl,
      medium: publicUrl,
      large: publicUrl,
      original: publicUrl,
    };
  }