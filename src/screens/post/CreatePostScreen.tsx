import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING, FEED_CONFIG } from '../../constants';
import { MediaUploadComponent } from '../../components/media';
import { LocationTag, FoodPost } from '../../types';
import { ImageUploadResult } from '../../services/mediaService';
import { usePostService } from '../../hooks/usePostService';
import { useLocationService } from '../../hooks/useLocationService';

export default function CreatePostScreen() {
  const navigation = useNavigation();
  const { createPost, state: postState } = usePostService();
  const { getCurrentLocation, hasLocationPermission } = useLocationService();

  const [imageResult, setImageResult] = useState<ImageUploadResult | null>(null);
  const [caption, setCaption] = useState('');
  const [locationTag, setLocationTag] = useState<LocationTag | null>(null);
  const [includeLocation, setIncludeLocation] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  const isFormValid = imageResult !== null;
  const remainingChars = FEED_CONFIG.MAX_CAPTION_LENGTH - caption.length;

  useEffect(() => {
    // Auto-enable location if permission is already granted
    const checkLocationPermission = async () => {
      const hasPermission = await hasLocationPermission();
      if (hasPermission) {
        setIncludeLocation(true);
        await handleGetLocation();
      }
    };

    checkLocationPermission();
  }, []);

  const handleImageUploaded = (result: ImageUploadResult) => {
    setImageResult(result);
  };

  const handleImageRemoved = () => {
    setImageResult(null);
  };

  const handleGetLocation = async () => {
    try {
      setIsLoadingLocation(true);
      const location = await getCurrentLocation();
      
      if (location) {
        setLocationTag({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          address: undefined, // Could be enhanced with reverse geocoding
        });
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert(
        'Location Error',
        'Unable to get your current location. Please try again or disable location tagging.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const handleLocationToggle = async () => {
    if (!includeLocation) {
      // Turning on location
      const hasPermission = await hasLocationPermission();
      if (!hasPermission) {
        Alert.alert(
          'Location Permission Required',
          'To tag your location, please allow location access in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => {/* Open settings */} },
          ]
        );
        return;
      }
      
      setIncludeLocation(true);
      await handleGetLocation();
    } else {
      // Turning off location
      setIncludeLocation(false);
      setLocationTag(null);
    }
  };

  const handleSubmit = async () => {
    if (!isFormValid) {
      Alert.alert('Missing Photo', 'Please add a photo to your post.');
      return;
    }

    if (!imageResult) {
      return;
    }

    try {
      const postData = {
        image_url: imageResult.publicUrl,
        caption: caption.trim() || undefined,
        location_tag: includeLocation ? locationTag : undefined,
        cloudinary_public_id: imageResult.cloudinaryPublicId,
        cloudinary_url: imageResult.cloudinaryUrl,
      };

      const newPost = await createPost(postData);
      
      if (newPost) {
        Alert.alert(
          'Post Created!',
          'Your food post has been shared successfully.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setImageResult(null);
                setCaption('');
                setLocationTag(null);
                setIncludeLocation(false);
                
                // Navigate back or to feed
                navigation.goBack();
              },
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert(
        'Upload Failed',
        'There was an error creating your post. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleCancel = () => {
    if (imageResult || caption.trim()) {
      Alert.alert(
        'Discard Post?',
        'Are you sure you want to discard this post?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleCancel}
            style={styles.headerButton}
            disabled={postState.isLoading}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>New Post</Text>
          
          <TouchableOpacity
            onPress={handleSubmit}
            style={[
              styles.headerButton,
              styles.shareButton,
              (!isFormValid || postState.isLoading) && styles.shareButtonDisabled,
            ]}
            disabled={!isFormValid || postState.isLoading}
          >
            <Text
              style={[
                styles.shareText,
                (!isFormValid || postState.isLoading) && styles.shareTextDisabled,
              ]}
            >
              {postState.isLoading ? 'Sharing...' : 'Share'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Image Upload */}
          <View style={styles.section}>
            <MediaUploadComponent
              onImageUploaded={handleImageUploaded}
              onImageRemoved={handleImageRemoved}
              uploadType="post"
              currentImageUrl={imageResult?.publicUrl}
              placeholder="Add a delicious photo of your food"
              aspectRatio={4 / 3}
              disabled={postState.isLoading}
            />
          </View>

          {/* Caption Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Caption</Text>
            <TextInput
              style={styles.captionInput}
              placeholder="Write a caption... (optional)"
              placeholderTextColor={COLORS.textSecondary}
              value={caption}
              onChangeText={setCaption}
              multiline
              maxLength={FEED_CONFIG.MAX_CAPTION_LENGTH}
              editable={!postState.isLoading}
            />
            <Text
              style={[
                styles.charCount,
                remainingChars < 20 && styles.charCountWarning,
                remainingChars < 0 && styles.charCountError,
              ]}
            >
              {remainingChars} characters remaining
            </Text>
          </View>

          {/* Location Toggle */}
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.locationToggle}
              onPress={handleLocationToggle}
              disabled={postState.isLoading || isLoadingLocation}
            >
              <View style={styles.locationToggleLeft}>
                <Ionicons
                  name={includeLocation ? 'location' : 'location-outline'}
                  size={24}
                  color={includeLocation ? COLORS.primary : COLORS.textSecondary}
                />
                <View style={styles.locationToggleText}>
                  <Text style={styles.locationToggleTitle}>
                    Add Location
                  </Text>
                  {includeLocation && locationTag && (
                    <Text style={styles.locationToggleSubtitle}>
                      {locationTag.address || `${locationTag.latitude.toFixed(4)}, ${locationTag.longitude.toFixed(4)}`}
                    </Text>
                  )}
                  {includeLocation && !locationTag && isLoadingLocation && (
                    <Text style={styles.locationToggleSubtitle}>
                      Getting location...
                    </Text>
                  )}
                </View>
              </View>
              
              <View
                style={[
                  styles.toggleSwitch,
                  includeLocation && styles.toggleSwitchActive,
                ]}
              >
                <View
                  style={[
                    styles.toggleSwitchThumb,
                    includeLocation && styles.toggleSwitchThumbActive,
                  ]}
                />
              </View>
            </TouchableOpacity>
            
            <Text style={styles.locationHelp}>
              {includeLocation
                ? 'Your post will be visible to users in your area'
                : 'Your post will only appear in the discovery feed'
              }
            </Text>
          </View>

          {/* Error Display */}
          {postState.error && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={20} color={COLORS.error} />
              <Text style={styles.errorText}>{postState.error}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  headerButton: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  cancelText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
  },
  shareButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
  },
  shareButtonDisabled: {
    backgroundColor: COLORS.border,
  },
  shareText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.background,
  },
  shareTextDisabled: {
    color: COLORS.textSecondary,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  captionInput: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    minHeight: 80,
    textAlignVertical: 'top',
    padding: 0,
  },
  charCount: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'right',
    marginTop: SPACING.xs,
  },
  charCountWarning: {
    color: COLORS.warning,
  },
  charCountError: {
    color: COLORS.error,
  },
  locationToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  locationToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  locationToggleText: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  locationToggleTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
  },
  locationToggleSubtitle: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  toggleSwitch: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.border,
    padding: 2,
    justifyContent: 'center',
  },
  toggleSwitchActive: {
    backgroundColor: COLORS.primary,
  },
  toggleSwitchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.background,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  toggleSwitchThumbActive: {
    transform: [{ translateX: 20 }],
  },
  locationHelp: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    lineHeight: 18,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error + '10',
    padding: SPACING.md,
    margin: SPACING.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.error + '30',
  },
  errorText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.error,
    marginLeft: SPACING.sm,
    flex: 1,
  },
});