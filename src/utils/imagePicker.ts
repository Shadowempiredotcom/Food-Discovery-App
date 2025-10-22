import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

export interface ImagePickerResult {
  uri: string;
  type: string;
  name: string;
}

export class ImagePickerService {
  /**
   * Request camera permissions
   */
  static async requestCameraPermissions(): Promise<boolean> {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'Please allow camera access to take photos for your profile.',
          [{ text: 'OK' }]
        );
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error requesting camera permissions:', error);
      return false;
    }
  }

  /**
   * Request media library permissions
   */
  static async requestMediaLibraryPermissions(): Promise<boolean> {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Photo Library Permission Required',
          'Please allow photo library access to select images for your profile.',
          [{ text: 'OK' }]
        );
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error requesting media library permissions:', error);
      return false;
    }
  }

  /**
   * Launch camera to take a photo
   */
  static async takePhoto(options: {
    allowsEditing?: boolean;
    aspect?: [number, number];
    quality?: number;
  } = {}): Promise<ImagePickerResult | null> {
    try {
      const hasPermission = await this.requestCameraPermissions();
      if (!hasPermission) {
        return null;
      }

      const {
        allowsEditing = true,
        aspect = [4, 3], // Default to 4:3 for food photos
        quality = 0.8,
      } = options;

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing,
        aspect,
        quality,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return null;
      }

      const asset = result.assets[0];
      return {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: `photo_${Date.now()}.jpg`,
      };
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
      return null;
    }
  }

  /**
   * Launch image picker to select from gallery
   */
  static async pickFromGallery(options: {
    allowsEditing?: boolean;
    aspect?: [number, number];
    quality?: number;
  } = {}): Promise<ImagePickerResult | null> {
    try {
      const hasPermission = await this.requestMediaLibraryPermissions();
      if (!hasPermission) {
        return null;
      }

      const {
        allowsEditing = true,
        aspect = [4, 3], // Default to 4:3 for food photos
        quality = 0.8,
      } = options;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing,
        aspect,
        quality,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return null;
      }

      const asset = result.assets[0];
      return {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: `image_${Date.now()}.jpg`,
      };
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to select image. Please try again.');
      return null;
    }
  }

  /**
   * Show image picker options (camera or gallery)
   */
  static async showImagePickerOptions(options: {
    title?: string;
    message?: string;
    allowsEditing?: boolean;
    aspect?: [number, number];
    quality?: number;
  } = {}): Promise<ImagePickerResult | null> {
    const {
      title = 'Select Photo',
      message = 'Choose how you want to select your photo',
      ...pickerOptions
    } = options;

    return new Promise((resolve) => {
      Alert.alert(
        title,
        message,
        [
          {
            text: 'Camera',
            onPress: async () => {
              const result = await this.takePhoto(pickerOptions);
              resolve(result);
            },
          },
          {
            text: 'Photo Library',
            onPress: async () => {
              const result = await this.pickFromGallery(pickerOptions);
              resolve(result);
            },
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => resolve(null),
          },
        ]
      );
    });
  }

  /**
   * Validate image file
   */
  static validateImage(imageResult: ImagePickerResult): { isValid: boolean; error?: string } {
    // Check file size (max 10MB)
    const maxSizeBytes = 10 * 1024 * 1024; // 10MB
    
    // Note: expo-image-picker doesn't provide file size directly
    // This would need to be implemented with additional file info if needed
    
    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(imageResult.type.toLowerCase())) {
      return {
        isValid: false,
        error: 'Please select a valid image file (JPEG, PNG, or WebP)',
      };
    }

    return { isValid: true };
  }

  /**
   * Get image dimensions
   */
  static async getImageDimensions(uri: string): Promise<{ width: number; height: number } | null> {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        resolve({
          width: image.width,
          height: image.height,
        });
      };
      image.onerror = () => {
        resolve(null);
      };
      image.src = uri;
    });
  }

  /**
   * Create image preview URL for display
   */
  static createPreviewUrl(uri: string): string {
    // For local URIs, return as-is
    if (uri.startsWith('file://') || uri.startsWith('content://')) {
      return uri;
    }
    
    // For remote URLs, return as-is
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
      return uri;
    }
    
    // Default fallback
    return uri;
  }
}

export default ImagePickerService;
  /**
 
  * Show food post image picker options
   */
  static async showFoodPostImagePicker(): Promise<ImagePickerResult | null> {
    return this.showImagePickerOptions({
      title: 'Add Food Photo',
      message: 'Share a delicious photo of your food',
      allowsEditing: true,
      aspect: [4, 3], // Good aspect ratio for food photos
      quality: 0.9, // Higher quality for food posts
    });
  }

  /**
   * Show profile image picker options
   */
  static async showProfileImagePicker(): Promise<ImagePickerResult | null> {
    return this.showImagePickerOptions({
      title: 'Select Profile Photo',
      message: 'Choose your profile photo',
      allowsEditing: true,
      aspect: [1, 1], // Square for profile photos
      quality: 0.8,
    });
  }

  /**
   * Take food photo with optimal settings
   */
  static async takeFoodPhoto(): Promise<ImagePickerResult | null> {
    return this.takePhoto({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.9,
    });
  }

  /**
   * Pick food photo from gallery with optimal settings
   */
  static async pickFoodPhotoFromGallery(): Promise<ImagePickerResult | null> {
    return this.pickFromGallery({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.9,
    });
  }