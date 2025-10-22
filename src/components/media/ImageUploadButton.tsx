import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMediaUpload } from '../../hooks/useMediaUpload';
import { ImageUploadResult } from '../../services/mediaService';

interface ImageUploadButtonProps {
  onImageUploaded: (result: ImageUploadResult) => void;
  uploadType?: 'post' | 'profile' | 'vendor';
  style?: any;
  disabled?: boolean;
  showProgress?: boolean;
}

export const ImageUploadButton: React.FC<ImageUploadButtonProps> = ({
  onImageUploaded,
  uploadType = 'post',
  style,
  disabled = false,
  showProgress = true,
}) => {
  const { uploadState, pickAndUploadImage } = useMediaUpload();

  const handlePress = async () => {
    if (disabled || uploadState.isUploading) {
      return;
    }

    try {
      const result = await pickAndUploadImage(uploadType);
      if (result) {
        onImageUploaded(result);
      }
    } catch (error) {
      Alert.alert('Upload Error', 'Failed to upload image. Please try again.');
    }
  };

  const getButtonText = () => {
    if (uploadState.isUploading) {
      return 'Uploading...';
    }
    
    switch (uploadType) {
      case 'profile':
        return 'Upload Profile Photo';
      case 'vendor':
        return 'Upload Business Photo';
      default:
        return 'Add Photo';
    }
  };

  const getIconName = () => {
    if (uploadState.isUploading) {
      return 'cloud-upload-outline';
    }
    return 'camera-outline';
  };

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[
          styles.button,
          disabled && styles.buttonDisabled,
          uploadState.isUploading && styles.buttonUploading,
        ]}
        onPress={handlePress}
        disabled={disabled || uploadState.isUploading}
        activeOpacity={0.7}
      >
        <View style={styles.buttonContent}>
          {uploadState.isUploading ? (
            <ActivityIndicator size="small" color="#fff" style={styles.icon} />
          ) : (
            <Ionicons
              name={getIconName() as any}
              size={20}
              color="#fff"
              style={styles.icon}
            />
          )}
          <Text style={styles.buttonText}>{getButtonText()}</Text>
        </View>
      </TouchableOpacity>

      {uploadState.error && (
        <Text style={styles.errorText}>{uploadState.error}</Text>
      )}

      {showProgress && uploadState.isUploading && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${uploadState.uploadProgress}%` },
              ]}
            />
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonUploading: {
    backgroundColor: '#4CAF50',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E5EA',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 2,
  },
});

export default ImageUploadButton;