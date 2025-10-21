import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/hooks/useAuth';
import { useUserProfile } from '@/hooks/useUserProfile';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { ImagePickerService } from '@/utils/imagePicker';
import { ProfileValidation } from '@/utils/profileValidation';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';
import { UserProfile } from '@/types';

export default function EditProfileScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { profile, updateProfile, uploadImage, isUpdating, isUploading } = useUserProfile();

  const [formData, setFormData] = useState({
    username: '',
    display_name: '',
    avatar_url: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormData({
        username: profile.username || '',
        display_name: profile.display_name || '',
        avatar_url: profile.avatar_url || '',
      });
    }
  }, [profile]);

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Username validation
    const usernameValidation = ProfileValidation.validateUsername(formData.username);
    if (!usernameValidation.isValid) {
      newErrors.username = usernameValidation.errors[0];
    }

    // Display name validation
    const displayNameValidation = ProfileValidation.validateDisplayName(formData.display_name);
    if (!displayNameValidation.isValid) {
      newErrors.display_name = displayNameValidation.errors[0];
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      const updates: Partial<UserProfile> = {
        username: ProfileValidation.sanitizeText(formData.username),
        display_name: ProfileValidation.sanitizeText(formData.display_name),
      };

      await updateProfile(updates);
      setHasChanges(false);
      Alert.alert('Success', 'Profile updated successfully!');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    }
  };

  const handleImagePicker = async () => {
    try {
      const imageResult = await ImagePickerService.showImagePickerOptions();
      
      if (imageResult) {
        const validation = ImagePickerService.validateImage(imageResult);
        if (!validation.isValid) {
          Alert.alert('Invalid Image', validation.error);
          return;
        }

        // Update local state immediately for better UX
        setFormData(prev => ({ ...prev, avatar_url: imageResult.uri }));
        setHasChanges(true);

        // Upload image
        await uploadImage({
          imageUri: imageResult.uri,
          imageType: imageResult.type,
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile image. Please try again.');
    }
  };

  const handleCancel = () => {
    if (hasChanges) {
      Alert.alert(
        'Discard Changes',
        'Are you sure you want to discard your changes?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { 
            text: 'Discard', 
            style: 'destructive',
            onPress: () => navigation.goBack()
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
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.headerButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Edit Profile</Text>
          
          <TouchableOpacity 
            onPress={handleSave} 
            style={styles.headerButton}
            disabled={!hasChanges || isUpdating}
          >
            <Text style={[
              styles.saveText,
              (!hasChanges || isUpdating) && styles.saveTextDisabled
            ]}>
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
          {/* Profile Image */}
          <View style={styles.imageSection}>
            <TouchableOpacity 
              style={styles.imageContainer} 
              onPress={handleImagePicker}
              disabled={isUploading}
            >
              {formData.avatar_url ? (
                <Image source={{ uri: formData.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={48} color={COLORS.textSecondary} />
                </View>
              )}
              
              <View style={styles.imageOverlay}>
                {isUploading ? (
                  <Ionicons name="hourglass" size={20} color={COLORS.background} />
                ) : (
                  <Ionicons name="camera" size={20} color={COLORS.background} />
                )}
              </View>
            </TouchableOpacity>
            
            <Text style={styles.imageHint}>Tap to change profile photo</Text>
          </View>

          {/* Form Fields */}
          <View style={styles.formSection}>
            <Input
              label="Username"
              placeholder="Enter your username"
              value={formData.username}
              onChangeText={(value) => handleInputChange('username', value)}
              error={errors.username}
              leftIcon="at"
              autoCapitalize="none"
              maxLength={30}
            />

            <Input
              label="Display Name"
              placeholder="Enter your display name"
              value={formData.display_name}
              onChangeText={(value) => handleInputChange('display_name', value)}
              error={errors.display_name}
              leftIcon="person"
              maxLength={50}
            />

            {/* Account Type Display */}
            <View style={styles.accountTypeSection}>
              <Text style={styles.accountTypeLabel}>Account Type</Text>
              <View style={styles.accountTypeContainer}>
                <Ionicons 
                  name={user?.user_type === 'vendor' ? 'business' : 'person'} 
                  size={20} 
                  color={COLORS.primary} 
                />
                <Text style={styles.accountTypeText}>
                  {user?.user_type === 'vendor' ? 'Food Business' : 'Food Lover'}
                </Text>
              </View>
              <Text style={styles.accountTypeHint}>
                Contact support to change your account type
              </Text>
            </View>
          </View>

          {/* Additional Actions */}
          <View style={styles.actionsSection}>
            <TouchableOpacity style={styles.actionItem}>
              <Ionicons name="key-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.actionText}>Change Password</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionItem}>
              <Ionicons name="notifications-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.actionText}>Notification Settings</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionItem}>
              <Ionicons name="shield-outline" size={20} color={COLORS.textSecondary} />
              <Text style={styles.actionText}>Privacy Settings</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerButton: {
    minWidth: 60,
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
  saveText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    textAlign: 'right',
  },
  saveTextDisabled: {
    color: COLORS.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  imageSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: SPACING.sm,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  imageHint: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
  },
  formSection: {
    padding: SPACING.lg,
  },
  accountTypeSection: {
    marginTop: SPACING.lg,
  },
  accountTypeLabel: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  accountTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    marginBottom: SPACING.xs,
  },
  accountTypeText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    marginLeft: SPACING.sm,
  },
  accountTypeHint: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
  },
  actionsSection: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  actionText: {
    flex: 1,
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    marginLeft: SPACING.sm,
  },
});