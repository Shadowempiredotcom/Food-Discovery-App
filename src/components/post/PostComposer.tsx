import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, FEED_CONFIG } from '../../constants';
import { MediaUploadComponent } from '../media';
import { LocationTag } from '../../types';
import { ImageUploadResult } from '../../services/mediaService';
import { useLocationService } from '../../hooks/useLocationService';

export interface PostComposerData {
  imageResult: ImageUploadResult | null;
  caption: string;
  locationTag: LocationTag | null;
  includeLocation: boolean;
}

interface PostComposerProps {
  data: PostComposerData;
  onChange: (data: PostComposerData) => void;
  disabled?: boolean;
  style?: any;
}

export const PostComposer: React.FC<PostComposerProps> = ({
  data,
  onChange,
  disabled = false,
  style,
}) => {
  const { getCurrentLocation, hasLocationPermission } = useLocationService();
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  const remainingChars = FEED_CONFIG.MAX_CAPTION_LENGTH - data.caption.length;

  useEffect(() => {
    // Auto-get location if include location is enabled but no location is set
    if (data.includeLocation && !data.locationTag && !isLoadingLocation) {
      handleGetLocation();
    }
  }, [data.includeLocation]);

  const handleImageUploaded = (result: ImageUploadResult) => {
    onChange({
      ...data,
      imageResult: result,
    });
  };

  const handleImageRemoved = () => {
    onChange({
      ...data,
      imageResult: null,
    });
  };

  const handleCaptionChange = (caption: string) => {
    onChange({
      ...data,
      caption,
    });
  };

  const handleGetLocation = async () => {
    try {
      setIsLoadingLocation(true);
      const location = await getCurrentLocation();
      
      if (location) {
        onChange({
          ...data,
          locationTag: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            address: undefined, // Could be enhanced with reverse geocoding
          },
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
    if (!data.includeLocation) {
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
      
      onChange({
        ...data,
        includeLocation: true,
      });
    } else {
      // Turning off location
      onChange({
        ...data,
        includeLocation: false,
        locationTag: null,
      });
    }
  };

  return (
    <View style={[styles.container, style]}>
      {/* Image Upload */}
      <View style={styles.section}>
        <MediaUploadComponent
          onImageUploaded={handleImageUploaded}
          onImageRemoved={handleImageRemoved}
          uploadType="post"
          currentImageUrl={data.imageResult?.publicUrl}
          placeholder="Add a delicious photo of your food"
          aspectRatio={4 / 3}
          disabled={disabled}
        />
      </View>

      {/* Caption Input */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Caption</Text>
        <TextInput
          style={styles.captionInput}
          placeholder="Write a caption... (optional)"
          placeholderTextColor={COLORS.textSecondary}
          value={data.caption}
          onChangeText={handleCaptionChange}
          multiline
          maxLength={FEED_CONFIG.MAX_CAPTION_LENGTH}
          editable={!disabled}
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
          disabled={disabled || isLoadingLocation}
        >
          <View style={styles.locationToggleLeft}>
            <Ionicons
              name={data.includeLocation ? 'location' : 'location-outline'}
              size={24}
              color={data.includeLocation ? COLORS.primary : COLORS.textSecondary}
            />
            <View style={styles.locationToggleText}>
              <Text style={styles.locationToggleTitle}>
                Add Location
              </Text>
              {data.includeLocation && data.locationTag && (
                <Text style={styles.locationToggleSubtitle}>
                  {data.locationTag.address || 
                    `${data.locationTag.latitude.toFixed(4)}, ${data.locationTag.longitude.toFixed(4)}`
                  }
                </Text>
              )}
              {data.includeLocation && !data.locationTag && isLoadingLocation && (
                <Text style={styles.locationToggleSubtitle}>
                  Getting location...
                </Text>
              )}
            </View>
          </View>
          
          <View
            style={[
              styles.toggleSwitch,
              data.includeLocation && styles.toggleSwitchActive,
            ]}
          >
            <View
              style={[
                styles.toggleSwitchThumb,
                data.includeLocation && styles.toggleSwitchThumbActive,
              ]}
            />
          </View>
        </TouchableOpacity>
        
        <Text style={styles.locationHelp}>
          {data.includeLocation
            ? 'Your post will be visible to users in your area'
            : 'Your post will only appear in the discovery feed'
          }
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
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
});

export default PostComposer;