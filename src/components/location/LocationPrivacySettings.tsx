import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Alert,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';
import { LocationPrivacySettings } from '@/utils/locationUtils';

interface LocationPrivacySettingsProps {
  onSettingsChange?: (settings: LocationPrivacySettings) => void;
}

const STORAGE_KEY = 'location_privacy_settings';

const DEFAULT_SETTINGS: LocationPrivacySettings = {
  shareExactLocation: false,
  shareApproximateLocation: true,
  shareLocationInPosts: true,
  allowLocationBasedRecommendations: true,
};

export function LocationPrivacySettingsComponent({ 
  onSettingsChange 
}: LocationPrivacySettingsProps) {
  const [settings, setSettings] = useState<LocationPrivacySettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedSettings = JSON.parse(stored);
        setSettings({ ...DEFAULT_SETTINGS, ...parsedSettings });
      }
    } catch (error) {
      console.error('Error loading location privacy settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (newSettings: LocationPrivacySettings) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
      setSettings(newSettings);
      onSettingsChange?.(newSettings);
    } catch (error) {
      console.error('Error saving location privacy settings:', error);
      Alert.alert('Error', 'Failed to save privacy settings');
    }
  };

  const updateSetting = (key: keyof LocationPrivacySettings, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    
    // Handle dependent settings
    if (key === 'shareExactLocation' && value) {
      // If enabling exact location, also enable approximate
      newSettings.shareApproximateLocation = true;
    } else if (key === 'shareApproximateLocation' && !value) {
      // If disabling approximate location, also disable exact
      newSettings.shareExactLocation = false;
      
      // Show warning about reduced functionality
      Alert.alert(
        'Location Sharing Disabled',
        'Disabling location sharing will limit your ability to discover nearby food posts and connect with local food enthusiasts.',
        [
          {
            text: 'Cancel',
            onPress: () => {}, // Don't update the setting
            style: 'cancel',
          },
          {
            text: 'Continue',
            onPress: () => saveSettings(newSettings),
          },
        ]
      );
      return;
    }
    
    saveSettings(newSettings);
  };

  const showLocationInfo = () => {
    Alert.alert(
      'Location Privacy',
      'Your location data helps us show you relevant nearby content and connect you with local food communities. You can control how your location is shared:\n\n' +
      '• Exact Location: Precise GPS coordinates\n' +
      '• Approximate Location: General area (within 2km)\n' +
      '• No Location: Location-based features disabled',
      [{ text: 'Got it' }]
    );
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading privacy settings...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Location Privacy</Text>
        <Text style={styles.subtitle}>
          Control how your location information is used and shared
        </Text>
      </View>

      <View style={styles.section}>
        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>Share Exact Location</Text>
            <Text style={styles.settingDescription}>
              Share your precise GPS coordinates for the most accurate nearby content
            </Text>
          </View>
          <Switch
            value={settings.shareExactLocation}
            onValueChange={(value) => updateSetting('shareExactLocation', value)}
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={settings.shareExactLocation ? COLORS.background : COLORS.textSecondary}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>Share Approximate Location</Text>
            <Text style={styles.settingDescription}>
              Share your general area (within 2km) for location-based features
            </Text>
          </View>
          <Switch
            value={settings.shareApproximateLocation}
            onValueChange={(value) => updateSetting('shareApproximateLocation', value)}
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={settings.shareApproximateLocation ? COLORS.background : COLORS.textSecondary}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Content & Features</Text>
        
        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>Location in Posts</Text>
            <Text style={styles.settingDescription}>
              Allow adding location tags to your food posts
            </Text>
          </View>
          <Switch
            value={settings.shareLocationInPosts}
            onValueChange={(value) => updateSetting('shareLocationInPosts', value)}
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={settings.shareLocationInPosts ? COLORS.background : COLORS.textSecondary}
            disabled={!settings.shareApproximateLocation}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>Location-Based Recommendations</Text>
            <Text style={styles.settingDescription}>
              Get personalized recommendations based on your location and activity
            </Text>
          </View>
          <Switch
            value={settings.allowLocationBasedRecommendations}
            onValueChange={(value) => updateSetting('allowLocationBasedRecommendations', value)}
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={settings.allowLocationBasedRecommendations ? COLORS.background : COLORS.textSecondary}
            disabled={!settings.shareApproximateLocation}
          />
        </View>
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.infoTitle}>Privacy Information</Text>
        <Text style={styles.infoText}>
          • Your location data is never shared with third parties without your consent
        </Text>
        <Text style={styles.infoText}>
          • You can change these settings at any time
        </Text>
        <Text style={styles.infoText}>
          • Disabling location sharing may limit some app features
        </Text>
        <Text style={styles.infoText}>
          • Location data is encrypted and stored securely
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  section: {
    paddingVertical: SPACING.md,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingContent: {
    flex: 1,
    marginRight: SPACING.md,
  },
  settingTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  settingDescription: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  infoSection: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    margin: SPACING.lg,
    borderRadius: 12,
  },
  infoTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  infoText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: SPACING.xs,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    padding: SPACING.xl,
  },
});

export default LocationPrivacySettingsComponent;