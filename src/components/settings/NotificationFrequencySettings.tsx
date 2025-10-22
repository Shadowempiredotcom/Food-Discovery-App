import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';

export interface NotificationFrequencySettings {
  digest_enabled: boolean;
  digest_frequency: 'daily' | 'weekly';
  digest_time: string;
  batch_similar: boolean;
  max_per_hour: number;
}

interface NotificationFrequencySettingsProps {
  settings: NotificationFrequencySettings;
  onUpdate: (settings: Partial<NotificationFrequencySettings>) => Promise<boolean>;
  isUpdating: boolean;
}

const FREQUENCY_OPTIONS = [
  { value: 'daily', label: 'Daily', description: 'Get a daily summary of your notifications' },
  { value: 'weekly', label: 'Weekly', description: 'Get a weekly summary every Sunday' },
] as const;

const MAX_PER_HOUR_OPTIONS = [1, 3, 5, 10, 20];

export const NotificationFrequencySettings: React.FC<NotificationFrequencySettingsProps> = ({
  settings,
  onUpdate,
  isUpdating,
}) => {
  const [showFrequencyOptions, setShowFrequencyOptions] = useState(false);
  const [showRateLimitOptions, setShowRateLimitOptions] = useState(false);

  const handleDigestToggle = async (enabled: boolean) => {
    await onUpdate({ digest_enabled: enabled });
  };

  const handleFrequencyChange = async (frequency: 'daily' | 'weekly') => {
    await onUpdate({ digest_frequency: frequency });
    setShowFrequencyOptions(false);
  };

  const handleBatchToggle = async (enabled: boolean) => {
    await onUpdate({ batch_similar: enabled });
  };

  const handleRateLimitChange = async (maxPerHour: number) => {
    await onUpdate({ max_per_hour: maxPerHour });
    setShowRateLimitOptions(false);
  };

  const formatDigestTime = (timeString: string): string => {
    const [hours, minutes] = timeString.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes);
    
    return date.toLocaleTimeString([], { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Notification Frequency</Text>
      <Text style={styles.sectionDescription}>
        Control how often you receive notifications
      </Text>

      {/* Digest Settings */}
      <View style={styles.settingItem}>
        <View style={styles.settingLeft}>
          <View style={styles.settingIcon}>
            <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
          </View>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Notification Digest</Text>
            <Text style={styles.settingDescription}>
              Get a summary instead of individual notifications
            </Text>
          </View>
        </View>
        <Switch
          value={settings.digest_enabled}
          onValueChange={handleDigestToggle}
          disabled={isUpdating}
          trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
          thumbColor={settings.digest_enabled ? COLORS.primary : COLORS.textSecondary}
        />
      </View>

      {settings.digest_enabled && (
        <>
          <TouchableOpacity
            style={styles.subSettingItem}
            onPress={() => setShowFrequencyOptions(!showFrequencyOptions)}
          >
            <Text style={styles.subSettingLabel}>Digest Frequency</Text>
            <View style={styles.subSettingValue}>
              <Text style={styles.subSettingValueText}>
                {FREQUENCY_OPTIONS.find(opt => opt.value === settings.digest_frequency)?.label}
              </Text>
              <Ionicons 
                name={showFrequencyOptions ? "chevron-up" : "chevron-down"} 
                size={16} 
                color={COLORS.textSecondary} 
              />
            </View>
          </TouchableOpacity>

          {showFrequencyOptions && (
            <View style={styles.optionsContainer}>
              {FREQUENCY_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionItem,
                    settings.digest_frequency === option.value && styles.selectedOption,
                  ]}
                  onPress={() => handleFrequencyChange(option.value)}
                >
                  <View style={styles.optionContent}>
                    <Text style={[
                      styles.optionTitle,
                      settings.digest_frequency === option.value && styles.selectedOptionText,
                    ]}>
                      {option.label}
                    </Text>
                    <Text style={styles.optionDescription}>{option.description}</Text>
                  </View>
                  {settings.digest_frequency === option.value && (
                    <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.subSettingItem}>
            <Text style={styles.subSettingLabel}>Digest Time</Text>
            <Text style={styles.subSettingValueText}>
              {formatDigestTime(settings.digest_time)}
            </Text>
          </View>
        </>
      )}

      {/* Rate Limiting */}
      <View style={styles.settingItem}>
        <View style={styles.settingLeft}>
          <View style={styles.settingIcon}>
            <Ionicons name="timer-outline" size={20} color={COLORS.primary} />
          </View>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Rate Limiting</Text>
            <Text style={styles.settingDescription}>
              Maximum notifications per hour
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.rateLimitButton}
          onPress={() => setShowRateLimitOptions(!showRateLimitOptions)}
        >
          <Text style={styles.rateLimitButtonText}>{settings.max_per_hour}</Text>
          <Ionicons 
            name={showRateLimitOptions ? "chevron-up" : "chevron-down"} 
            size={16} 
            color={COLORS.textSecondary} 
          />
        </TouchableOpacity>
      </View>

      {showRateLimitOptions && (
        <View style={styles.optionsContainer}>
          {MAX_PER_HOUR_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionItem,
                settings.max_per_hour === option && styles.selectedOption,
              ]}
              onPress={() => handleRateLimitChange(option)}
            >
              <Text style={[
                styles.optionTitle,
                settings.max_per_hour === option && styles.selectedOptionText,
              ]}>
                {option} per hour
              </Text>
              {settings.max_per_hour === option && (
                <Ionicons name="checkmark" size={20} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Batch Similar Notifications */}
      <View style={styles.settingItem}>
        <View style={styles.settingLeft}>
          <View style={styles.settingIcon}>
            <Ionicons name="layers-outline" size={20} color={COLORS.primary} />
          </View>
          <View style={styles.settingText}>
            <Text style={styles.settingTitle}>Batch Similar Notifications</Text>
            <Text style={styles.settingDescription}>
              Group similar notifications together (e.g., "3 people liked your post")
            </Text>
          </View>
        </View>
        <Switch
          value={settings.batch_similar}
          onValueChange={handleBatchToggle}
          disabled={isUpdating}
          trackColor={{ false: COLORS.border, true: COLORS.primary + '40' }}
          thumbColor={settings.batch_similar ? COLORS.primary : COLORS.textSecondary}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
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
  subSettingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    marginBottom: SPACING.xs,
  },
  subSettingLabel: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  subSettingValue: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subSettingValueText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    marginRight: SPACING.xs,
  },
  rateLimitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
  },
  rateLimitButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    marginRight: SPACING.xs,
  },
  optionsContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    marginBottom: SPACING.sm,
    overflow: 'hidden',
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  selectedOption: {
    backgroundColor: COLORS.primary + '10',
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  selectedOptionText: {
    color: COLORS.primary,
  },
  optionDescription: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});

export default NotificationFrequencySettings;