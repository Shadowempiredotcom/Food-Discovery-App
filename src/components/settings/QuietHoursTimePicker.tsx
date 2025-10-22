import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';

interface QuietHoursTimePickerProps {
  visible: boolean;
  startTime: string;
  endTime: string;
  onClose: () => void;
  onSave: (startTime: string, endTime: string) => void;
}

export const QuietHoursTimePicker: React.FC<QuietHoursTimePickerProps> = ({
  visible,
  startTime,
  endTime,
  onClose,
  onSave,
}) => {
  const [tempStartTime, setTempStartTime] = useState(startTime);
  const [tempEndTime, setTempEndTime] = useState(endTime);
  const [editingTime, setEditingTime] = useState<'start' | 'end' | null>(null);

  const formatDisplayTime = (timeString: string): string => {
    const [hours, minutes] = timeString.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes);
    
    return date.toLocaleTimeString([], { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const generateTimeOptions = (): string[] => {
    const times: string[] = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        times.push(timeString);
      }
    }
    return times;
  };

  const timeOptions = generateTimeOptions();

  const handleTimeSelect = (time: string) => {
    if (editingTime === 'start') {
      setTempStartTime(time);
    } else if (editingTime === 'end') {
      setTempEndTime(time);
    }
    setEditingTime(null);
  };

  const handleSave = () => {
    onSave(tempStartTime, tempEndTime);
    onClose();
  };

  const handleCancel = () => {
    setTempStartTime(startTime);
    setTempEndTime(endTime);
    setEditingTime(null);
    onClose();
  };

  const renderTimePicker = () => {
    if (editingTime) {
      const currentTime = editingTime === 'start' ? tempStartTime : tempEndTime;
      
      return (
        <View style={styles.timePickerContainer}>
          <View style={styles.timePickerHeader}>
            <TouchableOpacity onPress={() => setEditingTime(null)}>
              <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.timePickerTitle}>
              Select {editingTime === 'start' ? 'Start' : 'End'} Time
            </Text>
            <View style={{ width: 24 }} />
          </View>
          
          <ScrollView style={styles.timeList} showsVerticalScrollIndicator={false}>
            {timeOptions.map((time) => (
              <TouchableOpacity
                key={time}
                style={[
                  styles.timeOption,
                  time === currentTime && styles.selectedTimeOption,
                ]}
                onPress={() => handleTimeSelect(time)}
              >
                <Text style={[
                  styles.timeOptionText,
                  time === currentTime && styles.selectedTimeOptionText,
                ]}>
                  {formatDisplayTime(time)}
                </Text>
                {time === currentTime && (
                  <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      );
    }

    return (
      <View style={styles.timeSelectionContainer}>
        <TouchableOpacity
          style={styles.timeButton}
          onPress={() => setEditingTime('start')}
        >
          <Text style={styles.timeButtonLabel}>Start Time</Text>
          <Text style={styles.timeButtonValue}>{formatDisplayTime(tempStartTime)}</Text>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.timeButton}
          onPress={() => setEditingTime('end')}
        >
          <Text style={styles.timeButtonLabel}>End Time</Text>
          <Text style={styles.timeButtonValue}>{formatDisplayTime(tempEndTime)}</Text>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleCancel}>
              <Text style={styles.cancelButton}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Quiet Hours</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.saveButton}>Save</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.description}>
              Set the hours when you don't want to receive push notifications. 
              You'll still receive notifications, but they won't make sound or show alerts.
            </Text>

            {renderTimePicker()}

            <View style={styles.previewContainer}>
              <Ionicons name="moon-outline" size={24} color={COLORS.primary} />
              <Text style={styles.previewText}>
                Quiet hours: {formatDisplayTime(tempStartTime)} - {formatDisplayTime(tempEndTime)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  cancelButton: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
  },
  saveButton: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
  },
  content: {
    padding: SPACING.lg,
  },
  description: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  timeSelectionContainer: {
    marginVertical: SPACING.lg,
  },
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    marginBottom: SPACING.sm,
  },
  timeButtonLabel: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  timeButtonValue: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    flex: 1,
    textAlign: 'right',
    marginRight: SPACING.sm,
  },
  timePickerContainer: {
    flex: 1,
  },
  timePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  timePickerTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  timeList: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  timeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  selectedTimeOption: {
    backgroundColor: COLORS.primary + '10',
  },
  timeOptionText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
  },
  selectedTimeOptionText: {
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
  },
  previewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.primary + '10',
    borderRadius: 12,
    marginTop: SPACING.lg,
  },
  previewText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.text,
    marginLeft: SPACING.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
});

export default QuietHoursTimePicker;