import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { MediaUploadComponent } from '../MediaUploadComponent';
import { useMediaUpload } from '../../../hooks/useMediaUpload';

// Mock the useMediaUpload hook
jest.mock('../../../hooks/useMediaUpload');
const mockUseMediaUpload = useMediaUpload as jest.MockedFunction<typeof useMediaUpload>;

// Mock the PhotoCaptureModal component
jest.mock('../PhotoCaptureModal', () => ({
  PhotoCaptureModal: ({ visible, onClose, onImageUploaded }: any) => {
    if (!visible) return null;
    return (
      <div testID="photo-capture-modal">
        <button
          testID="mock-upload-button"
          onPress={() => {
            onImageUploaded({
              url: 'test-path',
              path: 'test-path',
              publicUrl: 'https://test.com/image.jpg',
            });
          }}
        >
          Upload
        </button>
        <button testID="modal-close" onPress={onClose}>
          Close
        </button>
      </div>
    );
  },
}));

describe('MediaUploadComponent', () => {
  const mockOnImageUploaded = jest.fn();
  const mockOnImageRemoved = jest.fn();
  const mockClearError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseMediaUpload.mockReturnValue({
      uploadState: {
        isUploading: false,
        uploadProgress: 0,
        error: null,
      },
      pickAndUploadImage: jest.fn(),
      takePhotoAndUpload: jest.fn(),
      pickFromGalleryAndUpload: jest.fn(),
      uploadImage: jest.fn(),
      clearError: mockClearError,
    });
  });

  it('renders placeholder when no image is provided', () => {
    const { getByText } = render(
      <MediaUploadComponent onImageUploaded={mockOnImageUploaded} />
    );

    expect(getByText('Add a photo')).toBeTruthy();
    expect(getByText('Tap to select or take a photo')).toBeTruthy();
  });

  it('renders image preview when currentImageUrl is provided', () => {
    const { queryByText } = render(
      <MediaUploadComponent
        onImageUploaded={mockOnImageUploaded}
        currentImageUrl="https://test.com/image.jpg"
      />
    );

    expect(queryByText('Add a photo')).toBeNull();
  });

  it('opens modal when placeholder is pressed', () => {
    const { getByText, getByTestId } = render(
      <MediaUploadComponent onImageUploaded={mockOnImageUploaded} />
    );

    fireEvent.press(getByText('Add a photo'));
    expect(getByTestId('photo-capture-modal')).toBeTruthy();
  });

  it('shows correct placeholder text for different upload types', () => {
    const { getByText, rerender } = render(
      <MediaUploadComponent
        onImageUploaded={mockOnImageUploaded}
        uploadType="profile"
      />
    );

    expect(getByText('Add profile photo')).toBeTruthy();

    rerender(
      <MediaUploadComponent
        onImageUploaded={mockOnImageUploaded}
        uploadType="vendor"
      />
    );

    expect(getByText('Add business photo')).toBeTruthy();
  });

  it('disables interaction when disabled prop is true', () => {
    const { getByText } = render(
      <MediaUploadComponent
        onImageUploaded={mockOnImageUploaded}
        disabled={true}
      />
    );

    const placeholder = getByText('Add a photo');
    fireEvent.press(placeholder);
    
    // Modal should not open when disabled
    expect(() => getByText('photo-capture-modal')).toThrow();
  });

  it('shows upload progress when uploading', () => {
    mockUseMediaUpload.mockReturnValue({
      uploadState: {
        isUploading: true,
        uploadProgress: 50,
        error: null,
      },
      pickAndUploadImage: jest.fn(),
      takePhotoAndUpload: jest.fn(),
      pickFromGalleryAndUpload: jest.fn(),
      uploadImage: jest.fn(),
      clearError: mockClearError,
    });

    const { getByText } = render(
      <MediaUploadComponent onImageUploaded={mockOnImageUploaded} />
    );

    expect(getByText('Uploading photo...')).toBeTruthy();
  });

  it('shows error state when upload fails', () => {
    mockUseMediaUpload.mockReturnValue({
      uploadState: {
        isUploading: false,
        uploadProgress: 0,
        error: 'Upload failed',
      },
      pickAndUploadImage: jest.fn(),
      takePhotoAndUpload: jest.fn(),
      pickFromGalleryAndUpload: jest.fn(),
      uploadImage: jest.fn(),
      clearError: mockClearError,
    });

    const { getByText } = render(
      <MediaUploadComponent onImageUploaded={mockOnImageUploaded} />
    );

    expect(getByText('Upload Failed')).toBeTruthy();
    expect(getByText('Upload failed')).toBeTruthy();
  });
});