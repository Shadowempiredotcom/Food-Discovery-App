import { useMemo } from 'react';
import { MediaService } from '../services/mediaService';
import { CloudinaryService } from '../services/cloudinaryService';

export interface UseFoodPostImageOptions {
  width?: number;
  height?: number;
  quality?: number;
  cloudinaryPublicId?: string;
}

export interface UseFoodPostImageReturn {
  foodPostUrl: string;
  thumbnailUrl: string;
  smallUrl: string;
  mediumUrl: string;
  largeUrl: string;
  isCloudinaryEnabled: boolean;
}

export const useFoodPostImage = (
  imageUrl: string,
  options: UseFoodPostImageOptions = {}
): UseFoodPostImageReturn => {
  const isCloudinaryEnabled = CloudinaryService.isConfigured();

  const foodPostUrl = useMemo(() => {
    if (!imageUrl) return '';
    
    return MediaService.getFoodPostUrl(imageUrl, {
      width: options.width || 800,
      height: options.height || 600,
      quality: options.quality || 85,
      cloudinaryPublicId: options.cloudinaryPublicId,
    });
  }, [imageUrl, options.width, options.height, options.quality, options.cloudinaryPublicId]);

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
        small: '',
        medium: '',
        large: '',
      };
    }
    
    const urls = MediaService.getResponsiveUrls(imageUrl, options.cloudinaryPublicId);
    return {
      small: urls.small,
      medium: urls.medium,
      large: urls.large,
    };
  }, [imageUrl, options.cloudinaryPublicId]);

  return {
    foodPostUrl,
    thumbnailUrl,
    smallUrl: responsiveUrls.small,
    mediumUrl: responsiveUrls.medium,
    largeUrl: responsiveUrls.large,
    isCloudinaryEnabled,
  };
};

export default useFoodPostImage;