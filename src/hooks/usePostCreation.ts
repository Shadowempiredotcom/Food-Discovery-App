import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { PostComposerData } from '../components/post/PostComposer';
import { PostValidation, PostValidationResult } from '../utils/postValidation';
import { usePostService } from './usePostService';
import { useAuth } from './useAuth';
import { FoodPost } from '../types';

export interface UsePostCreationState {
  isCreating: boolean;
  error: string | null;
  validation: PostValidationResult | null;
}

export interface UsePostCreationReturn {
  state: UsePostCreationState;
  createPost: (data: PostComposerData) => Promise<FoodPost | null>;
  validatePost: (data: PostComposerData) => PostValidationResult;
  clearError: () => void;
}

export const usePostCreation = (): UsePostCreationReturn => {
  const { user } = useAuth();
  const { createPost: createPostService } = usePostService();
  
  const [state, setState] = useState<UsePostCreationState>({
    isCreating: false,
    error: null,
    validation: null,
  });

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const validatePost = useCallback((data: PostComposerData): PostValidationResult => {
    const postData = {
      imageResult: data.imageResult,
      caption: data.caption,
      locationTag: data.locationTag,
      includeLocation: data.includeLocation,
    };

    // Use vendor validation for vendor users
    const validation = user?.user_type === 'vendor'
      ? PostValidation.validateVendorPost(postData)
      : PostValidation.validatePost(postData);

    setState(prev => ({ ...prev, validation }));
    return validation;
  }, [user]);

  const createPost = useCallback(async (data: PostComposerData): Promise<FoodPost | null> => {
    if (!user) {
      setState(prev => ({ ...prev, error: 'User not authenticated' }));
      return null;
    }

    try {
      setState(prev => ({ ...prev, isCreating: true, error: null }));

      // Validate post data
      const validation = validatePost(data);
      
      if (!validation.isValid) {
        const errorMessage = validation.errors.join('\n');
        setState(prev => ({ 
          ...prev, 
          isCreating: false, 
          error: errorMessage 
        }));
        
        Alert.alert('Validation Error', errorMessage);
        return null;
      }

      // Show warnings if any
      if (validation.warnings.length > 0) {
        const warningMessage = validation.warnings.join('\n');
        
        return new Promise((resolve) => {
          Alert.alert(
            'Post Warnings',
            warningMessage + '\n\nDo you want to continue?',
            [
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => {
                  setState(prev => ({ ...prev, isCreating: false }));
                  resolve(null);
                },
              },
              {
                text: 'Continue',
                onPress: async () => {
                  const result = await proceedWithCreation(data);
                  resolve(result);
                },
              },
            ]
          );
        });
      }

      return await proceedWithCreation(data);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create post';
      setState(prev => ({ 
        ...prev, 
        isCreating: false, 
        error: errorMessage 
      }));
      return null;
    }
  }, [user, validatePost]);

  const proceedWithCreation = async (data: PostComposerData): Promise<FoodPost | null> => {
    if (!data.imageResult) {
      throw new Error('Image is required');
    }

    const postData = {
      image_url: data.imageResult.publicUrl,
      caption: PostValidation.sanitizeCaption(data.caption) || undefined,
      location_tag: data.includeLocation ? data.locationTag : undefined,
      cloudinary_public_id: data.imageResult.cloudinaryPublicId,
      cloudinary_url: data.imageResult.cloudinaryUrl,
    };

    const newPost = await createPostService(postData);
    
    if (newPost) {
      setState(prev => ({ 
        ...prev, 
        isCreating: false,
        validation: null,
      }));
    } else {
      setState(prev => ({ 
        ...prev, 
        isCreating: false,
        error: 'Failed to create post',
      }));
    }

    return newPost;
  };

  return {
    state,
    createPost,
    validatePost,
    clearError,
  };
};

export default usePostCreation;