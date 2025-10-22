import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ImageUploadResult } from '../../services/mediaService';
import { PhotoCaptureModal } from './PhotoCaptureModal';
import { ImagePreview } from './ImagePreview';
import { PhotoUploadProgress } from './PhotoUploadProgress';
import { useMediaUpload } from '../../hooks/useMediaUpload';

interface MediaUploadComponentProps {
  onImageUploaded: (result: ImageUploadResult) => void;
  onImageRemoved?: () => void;
  uploadType?: 'post' | 'profile' | 'vendor';
  currentImageUrl?: string;
  placeholder?: string;
  aspectRatio?: number;
  style?: any;
  disabled?: boolean;
}

export const MediaUploadComponent: React.FC<MediaUploadComponentProps> = ({
  onImageUploaded,
  onImageRemoved,
  uploadType = 'post',
  currentImageUrl,
  placeholder = 'Add a photo',
  aspectRatio = 4 / 3,
  style,
  disabled = false,
}) => {
  const [showModal, setShowModal] = useState(false);
  const { uploadState, clearError } = useMediaUpload();

  const handleImageUploaded = (result: ImageUploadResult) => {
    onImageUploaded(result);
    setShowModal(false);
  };

  const handleRemoveImage = () => {
    if (onImageRemoved) {
      onImageRemoved();
    }
    clearError();
  };

  const handleOpenModal = () => {
    if (disabled) return;
    clearError();
    setShowModal(true);
  };

  const getPlaceholderText = () => {
    switch (uploadType) {
      case 'profile':
        return 'Add profile photo';
      case 'vendor':
        return 'Add business photo';
      default:
        return placeholder;
    }
  };

  const getModalTitle = () => {
    switch (uploadType) {
      case 'profile':
        return 'Profile Photo';
      case 'vendor':
        return 'Business Photo';
      default:
        return 'Add Photo';
    }
  };

  return (
    <View style={[styles.container, style]}>
      {currentImageUrl ? (
        <ImagePreview
          imageUrl={currentImageUrl}
          onPress={handleOpenModal}
          onRemove={handleRemoveImage}
          showRemoveButton={!disabled}
          aspectRatio={aspectRatio}
        />
      ) : (
        <TouchableOpacity
          style={[
            styles.placeholderContainer,
            { aspectRatio },
            disabled && styles.placeholderDisabled,
          ]}
          onPress={handleOpenModal}
          disabled={disabled}
          activeOpacity={0.7}
        >
          <View style={styles.placeholderContent}>
            <Ionicons
              name="camera-outline"
              size={48}
              color={disabled ? '#ccc' : '#007AFF'}
            />
            <Text
              style={[
                styles.placeholderText,
                disabled && styles.placeholderTextDisabled,
              ]}
            >
              {getPlaceholderText()}
            </Text>
            <Text
              style={[
                styles.placeholderSubtext,
                disabled && styles.placeholderTextDisabled,
              ]}
            >
              Tap to select or take a photo
            </Text>
          </View>
        </TouchableOpacity>
      )}

      <PhotoUploadProgress
        isUploading={uploadState.isUploading}
        progress={uploadState.uploadProgress}
        error={uploadState.error}
        onRetry={() => {
          clearError();
          setShowModal(true);
        }}
      />

      <PhotoCaptureModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onImageUploaded={handleImageUploaded}
        uploadType={uploadType}
        title={getModalTitle()}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  placeholderContainer: {
    backgroundColor: '#F8F9FA',
    borderWidth: 2,
    borderColor: '#E5E5EA',
    borderStyle: 'dashed',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  placeholderDisabled: {
    backgroundColor: '#F5F5F5',
    borderColor: '#D1D1D6',
  },
  placeholderContent: {
    alignItems: 'center',
    gap: 8,
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    textAlign: 'center',
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  placeholderTextDisabled: {
    color: '#ccc',
  },
});

export default MediaUploadComponent;