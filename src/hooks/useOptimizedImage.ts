import { useMemo } from 'react';
import { MediaService } from '../services/mediaService';
import { CloudinaryService } from '../services/cloudinaryService';
import { ResponsiveImageUrls } from '../types';

export interface UseOptimizedImageOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
  cloudinaryPublicId?: string;
}

export interface UseOptimizedImageReturn {
  optimizedUrl: string;
  thumbnailUrl: string;
  responsiveUrls: ResponsiveImageUrls;
  isCloudinaryEnabled: boolean;
}

export const useOptimizedImage = (
  imageUrl: string,
  options: UseOptimizedImageOptions = {}
): UseOptimizedImageReturn => {
  const isCloudinaryEnabled = CloudinaryService.isConfigured();

  const optimizedUrl = useMemo(() => {
    if (!imageUrl) return '';
    
    return MediaService.getOptimizedImageUrl(imageUrl, {
      width: options.width,
      height: options.height,
      quality: options.quality,
      format: options.format,
      cloudinaryPublicId: options.cloudinaryPublicId,
    });
  }, [imageUrl, options.width, options.height, options.quality, options.format, options.cloudinaryPublicId]);

  const thumbnailUrl = useMemo(() => {
    if (!imageUrl) return '';
    
    return MediaService.getThumbnailUrl(
      imageUrl,
      150,
      options.cloudinaryPublicId
    );
  }, [imageUrl, options.cloudinaryPublicId]);

  const responsiveUrls = useMemo(() => {
    if (!imageUrl) {
      return {
        thumbnail: '',
        small: '',
        medium: '',
        large: '',
        original: '',
      };
    }
    
    return MediaService.getResponsiveUrls(imageUrl, options.cloudinaryPublicId);
  }, [imageUrl, options.cloudinaryPublicId]);

  return {
    optimizedUrl,
    thumbnailUrl,
    responsiveUrls,
    isCloudinaryEnabled,
  };
};

export default useOptimizedImage;