import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { ImagePickerResult, ImagePickerService } from '../utils/imagePicker';
import { MediaService, ImageUploadResult } from '../services/mediaService';
import { useAuth } from './useAuth';

export interface MediaUploadState {
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
}

export interface UseMediaUploadReturn {
  uploadState: MediaUploadState;
  pickAndUploadImage: (type?: 'post' | 'profile' | 'vendor') => Promise<ImageUploadResult | null>;
  takePhotoAndUpload: (type?: 'post' | 'profile' | 'vendor') => Promise<ImageUploadResult | null>;
  pickFromGalleryAndUpload: (type?: 'post' | 'profile' | 'vendor') => Promise<ImageUploadResult | null>;
  uploadImage: (imageResult: ImagePickerResult, type?: 'post' | 'profile' | 'vendor') => Promise<ImageUploadResult | null>;
  clearError: () => void;
}

export const useMediaUpload = (): UseMediaUploadReturn => {
  const { user } = useAuth();
  const [uploadState, setUploadState] = useState<MediaUploadState>({
    isUploading: false,
    uploadProgress: 0,
    error: null,
  });

  const clearError = useCallback(() => {
    setUploadState(prev => ({ ...prev, error: null }));
  }, []);

  const setUploading = useCallback((isUploading: boolean) => {
    setUploadState(prev => ({ ...prev, isUploading }));
  }, []);

  const setError = useCallback((error: string) => {
    setUploadState(prev => ({ ...prev, error, isUploading: false }));
  }, []);

  const uploadImage = useCallback(async (
    imageResult: ImagePickerResult,
    type: 'post' | 'profile' | 'vendor' = 'post'
  ): Promise<ImageUploadResult | null> => {
    if (!user) {
      setError('User not authenticated');
      return null;
    }

    try {
      setUploading(true);
      clearError();

      // Validate image
      const validation = ImagePickerService.validateImage(imageResult);
      if (!validation.isValid) {
        setError(validation.error || 'Invalid image');
        return null;
      }

      // Upload image
      const result = await MediaService.uploadImage(imageResult, user.id, type);
      
      setUploading(false);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      setError(errorMessage);
      return null;
    }
  }, [user, setUploading, setError, clearError]);

  const pickAndUploadImage = useCallback(async (
    type: 'post' | 'profile' | 'vendor' = 'post'
  ): Promise<ImageUploadResult | null> => {
    try {
      let imageResult: ImagePickerResult | null = null;

      if (type === 'post') {
        imageResult = await ImagePickerService.showFoodPostImagePicker();
      } else {
        imageResult = await ImagePickerService.showProfileImagePicker();
      }

      if (!imageResult) {
        return null;
      }

      return await uploadImage(imageResult, type);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to pick and upload image';
      setError(errorMessage);
      return null;
    }
  }, [uploadImage, setError]);

  const takePhotoAndUpload = useCallback(async (
    type: 'post' | 'profile' | 'vendor' = 'post'
  ): Promise<ImageUploadResult | null> => {
    try {
      let imageResult: ImagePickerResult | null = null;

      if (type === 'post') {
        imageResult = await ImagePickerService.takeFoodPhoto();
      } else {
        imageResult = await ImagePickerService.takePhoto({ 
          aspect: [1, 1], 
          quality: 0.8 
        });
      }

      if (!imageResult) {
        return null;
      }

      return await uploadImage(imageResult, type);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to take photo and upload';
      setError(errorMessage);
      return null;
    }
  }, [uploadImage, setError]);

  const pickFromGalleryAndUpload = useCallback(async (
    type: 'post' | 'profile' | 'vendor' = 'post'
  ): Promise<ImageUploadResult | null> => {
    try {
      let imageResult: ImagePickerResult | null = null;

      if (type === 'post') {
        imageResult = await ImagePickerService.pickFoodPhotoFromGallery();
      } else {
        imageResult = await ImagePickerService.pickFromGallery({ 
          aspect: [1, 1], 
          quality: 0.8 
        });
      }

      if (!imageResult) {
        return null;
      }

      return await uploadImage(imageResult, type);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to pick from gallery and upload';
      setError(errorMessage);
      return null;
    }
  }, [uploadImage, setError]);

  return {
    uploadState,
    pickAndUploadImage,
    takePhotoAndUpload,
    pickFromGalleryAndUpload,
    uploadImage,
    clearError,
  };
};

export default useMediaUpload;