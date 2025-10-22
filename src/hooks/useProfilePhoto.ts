import { useMemo } from 'react';
import { MediaService } from '../services/mediaService';
import { CloudinaryService } from '../services/cloudinaryService';

export interface UseProfilePhotoOptions {
  size?: number;
  cloudinaryPublicId?: string;
}

export interface UseProfilePhotoReturn {
  profilePhotoUrl: string;
  smallProfileUrl: string;
  mediumProfileUrl: string;
  largeProfileUrl: string;
  isCloudinaryEnabled: boolean;
}

export const useProfilePhoto = (
  imageUrl: string,
  options: UseProfilePhotoOptions = {}
): UseProfilePhotoReturn => {
  const isCloudinaryEnabled = CloudinaryService.isConfigured();

  const profilePhotoUrl = useMemo(() => {
    if (!imageUrl) return '';
    
    return MediaService.getProfilePhotoUrl(
      imageUrl,
      options.size || 200,
      options.cloudinaryPublicId
    );
  }, [imageUrl, options.size, options.cloudinaryPublicId]);

  const smallProfileUrl = useMemo(() => {
    if (!imageUrl) return '';
    
    return MediaService.getProfilePhotoUrl(
      imageUrl,
      50,
      options.cloudinaryPublicId
    );
  }, [imageUrl, options.cloudinaryPublicId]);

  const mediumProfileUrl = useMemo(() => {
    if (!imageUrl) return '';
    
    return MediaService.getProfilePhotoUrl(
      imageUrl,
      100,
      options.cloudinaryPublicId
    );
  }, [imageUrl, options.cloudinaryPublicId]);

  const largeProfileUrl = useMemo(() => {
    if (!imageUrl) return '';
    
    return MediaService.getProfilePhotoUrl(
      imageUrl,
      300,
      options.cloudinaryPublicId
    );
  }, [imageUrl, options.cloudinaryPublicId]);

  return {
    profilePhotoUrl,
    smallProfileUrl,
    mediumProfileUrl,
    largeProfileUrl,
    isCloudinaryEnabled,
  };
};

export default useProfilePhoto;