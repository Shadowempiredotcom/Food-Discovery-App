import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Switch,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { useNotificationContext } from '../../contexts/NotificationContext';
import { NotificationSettings } from '../../hooks/useNotifications';
import { QuietHoursTimePicker } from '../../components/settings/QuietHoursTimePicker';
import { NotificationFrequencySettings } from '../../components/settings/NotificationFrequencySettings';

interface SettingItem {
  key: keyof NotificationSettings;
  title: string;
  description: string;
  icon: string;
}

const NOTIFICATION_SETTINGS: SettingItem[] = [
  {
    key: 'likes',
    title: 'Likes',
    description: 'When someone likes your posts',
    icon: 'heart-outline',
  },
  {
    key: 'comments',
    title: 'Comments',
    description: 'When someone comments on your posts',
    icon: 'chatbubble-outline',
  },
  {
    key: 'follows',
    title: 'New Followers',
    description: 'When someone follows you',
    icon: 'person-add-outline',
  },
  {
    key: 'new_posts',
    title: 'New Posts',
    description: 'When people you follow share new posts',
    icon: 'camera-outline',
  },
];

export default function NotificationSettingsScreen() {
  const navigation = useNavigation();
  const {
    state,
    requestPermissions,
    registerDevice,
    unregisterDevice,
    updateSettings,
    clearError,
  } = useNotificationContext();

  const [isUpdating, setIsUpdating] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const handlePermissionRequest = useCallback(async () => {
    try {
      const granted = await requestPermissions();
      if (granted) {
        await registerDevice();
        Alert.alert(
          'Notifications Enabled',
          'You will now receive push notifications for your selected preferences.'
        );
      } else {
        Alert.alert(
          'Permission Denied',
          'To receive notifications, please enable them in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {
              // This would open device settings
              // Linking.openSettings();
            }},
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to enable notifications. Please try again.');
    }
  }, [requestPermissions, registerDevice]);

  const handleDisableNotifications = useCallback(async () => {
    Alert.alert(
      'Disable Notifications',
      'Are you sure you want to disable all push notifications?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disable',
          style: 'destructive',
          onPress: async () => {
            try {
              await unregisterDevice();
              Alert.alert('Notifications Disabled', 'You will no longer receive push notifications.');
            } catch (error) {
              Alert.alert('Error', 'Failed to disable notifications. Please try again.');
            }
          },
        },
      ]
    );
  }, [unregisterDevice]);

  const handleSettingToggle = useCallback(async (
    key: keyof NotificationSettings,
    value: boolean
  ) => {
    if (!state.settings) return;

    setIsUpdating(true);
    try {
      const success = await updateSettings({ [key]: value });
      if (!success) {
        Alert.alert('Error', 'Failed to update notification settings. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update notification settings. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  }, [state.settings, updateSettings]);

  const handleQuietHoursToggle = useCallback(async (enabled: boolean) => {
    if (!state.settings) return;

    setIsUpdating(true);
    try {
      const success = await updateSettings({ quiet_hours_enabled: enabled });
      if (!success) {
        Alert.alert('Error', 'Failed to update quiet hours setting. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update quiet hours setting. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  }, [state.settings, updateSettings]);

  const handleQuietHoursTimeUpdate = useCallback(async (startTime: string, endTime: string) => {
    if (!state.settings) return;

    setIsUpdating(true);
    try {
      const success = await updateSettings({
        quiet_hours_start: startTime,
        quiet_hours_end: endTime,
      });
      if (!success) {
        Alert.alert('Error', 'Failed to update quiet hours times. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update quiet hours times. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  }, [state.settings, updateSettings]);

  const handleFrequencySettingsUpdate = useCallback(async (newSettings: any) => {
    return await updateSettings(newSettings);
  }, [updateSettings]);

  const renderPermissionSection = () => {
    if (!state.isInitialized) {
      return (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Initializing...</Text>
        </View>
      );
    }

    if (!state.hasPermission) {
      return (
        <View style={styles.section}>
          <View style={styles.permissionCard}>
            <Ionicons name="notifications-off-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.permissionTitle}>Enable Notifications</Text>
            <Text style={styles.permissionDescription}>
              Get notified when people interact with your posts and when accounts you follow share new content.
            </Text>
            <TouchableOpacity
              style={styles.enableButton}
              onPress={handlePermissionRequest}
              disabled={state.isLoading}
            >
              <Text style={styles.enableButtonText}>
                {state.isLoading ? 'Enabling...' : 'Enable Notifications'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.section}>
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
            <Text style={styles.statusTitle}>Notifications Enabled</Text>
          </View>
          <Text style={styles.statusDescription}>
            You're all set to receive push notifications based on your preferences below.
          </Text>
          <TouchableOpacity
            style={styles.disableButton}
            onPress={handleDisableNotifications}
          >
            <Text style={styles.disableButtonText}>Disable All Notifications</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderNotificationSettings = () => {
    if (!state.hasPermission || !state.settings) {
      return null;
    }

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notification Types</Text>
        <Text style={styles.sectionDescription}>
          Choose which notifications you'd like to receive
        </Text>

        {NOTIFICATION_SETTINGS.map((setting) => (
          <View key={setting.key} style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name={setting.icon as any} size={20} color={COLORS.primary} />
              </View>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>{setting.title}</Text>
                <Text style={styles.settingDescription}>{setting.description}</Text>
              </View>
            </View>
            <Switch
              value={state.settings[setting.key] as boolean}
              onValueChange={(value) => handleSettingToggle(setting.key, value)}
              disabled={isUpdating}
              trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
              thumbColor={state.settings[setting.key] ? COLORS.primary : COLORS.textSecondary}
            />
          </View>
        ))}
      </View>
    );
  };

  const renderQuietHours = () => {
    if (!state.hasPermission || !state.settings) {
      return null;
    }

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quiet Hours</Text>
        <Text style={styles.sectionDescription}>
          Pause notifications during specific hours
        </Text>

        <View style={styles.settingItem}>
          <View style={styles.settingLeft}>
            <View style={styles.settingIcon}>
              <Ionicons name="moon-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Enable Quiet Hours</Text>
              <Text style={styles.settingDescription}>
                {state.settings.quiet_hours_enabled
                  ? `${state.settings.quiet_hours_start} - ${state.settings.quiet_hours_end}`
                  : 'No quiet hours set'
                }
              </Text>
            </View>
          </View>
          <Switch
            value={state.settings.quiet_hours_enabled}
            onValueChange={handleQuietHoursToggle}
            disabled={isUpdating}
            trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
            thumbColor={state.settings.quiet_hours_enabled ? COLORS.primary : COLORS.textSecondary}
          />
        </View>

        {state.settings.quiet_hours_enabled && (
          <TouchableOpacity 
            style={styles.timeSettingButton}
            onPress={() => setShowTimePicker(true)}
          >
            <Text style={styles.timeSettingText}>
              Adjust Quiet Hours ({state.settings.quiet_hours_start} - {state.settings.quiet_hours_end})
            </Text>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderFrequencySettings = () => {
    if (!state.hasPermission || !state.settings) {
      return null;
    }

    const frequencySettings = {
      digest_enabled: state.settings.digest_enabled,
      digest_frequency: state.settings.digest_frequency,
      digest_time: state.settings.digest_time,
      batch_similar: state.settings.batch_similar,
      max_per_hour: state.settings.max_per_hour,
    };

    return (
      <NotificationFrequencySettings
        settings={frequencySettings}
        onUpdate={handleFrequencySettingsUpdate}
        isUpdating={isUpdating}
      />
    );
  };

  const renderError = () => {
    if (!state.error) return null;

    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={24} color={COLORS.error} />
        <Text style={styles.errorText}>{state.error}</Text>
        <TouchableOpacity
          style={styles.errorButton}
          onPress={clearError}
        >
          <Text style={styles.errorButtonText}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderError()}
        {renderPermissionSection()}
        {renderNotificationSettings()}
        {renderQuietHours()}
        {renderFrequencySettings()}

        {/* Notification History Link */}
        {state.hasPermission && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.historyButton}
              onPress={() => navigation.navigate('NotificationHistory' as never)}
            >
              <View style={styles.historyButtonLeft}>
                <Ionicons name="time-outline" size={20} color={COLORS.primary} />
                <Text style={styles.historyButtonText}>Notification History</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Info Section */}
        <View style={styles.section}>
          <View style={styles.infoCard}>
            <Ionicons name="information-circle-outline" size={24} color={COLORS.primary} />
            <Text style={styles.infoText}>
              You can always change these settings later. Notifications help you stay connected with the FoodLoop community.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Quiet Hours Time Picker Modal */}
      {state.settings && (
        <QuietHoursTimePicker
          visible={showTimePicker}
          startTime={state.settings.quiet_hours_start}
          endTime={state.settings.quiet_hours_end}
          onClose={() => setShowTimePicker(false)}
          onSave={handleQuietHoursTimeUpdate}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  section: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.lg,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  sectionDescription: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
    lineHeight: 20,
  },
  permissionCard: {
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  permissionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  permissionDescription: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  enableButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  enableButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.background,
  },
  statusCard: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.success + '20',
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statusTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.success,
    marginLeft: SPACING.sm,
  },
  statusDescription: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  disableButton: {
    alignSelf: 'flex-start',
  },
  disableButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.error,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
  },
  timeSettingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    marginTop: SPACING.sm,
  },
  timeSettingText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.md,
    backgroundColor: COLORS.primary + '10',
    borderRadius: 12,
  },
  infoText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.text,
    lineHeight: 20,
    marginLeft: SPACING.sm,
    flex: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    margin: SPACING.md,
    backgroundColor: COLORS.error + '10',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.error + '20',
  },
  errorText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.error,
    flex: 1,
    marginLeft: SPACING.sm,
  },
  errorButton: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  errorButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.error,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  historyButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    marginLeft: SPACING.sm,
  },
});