import React, { useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { useFeedNavigation, FeedType } from '../../hooks/useFeedNavigation';
import { useFeedStateManager } from '../../hooks/useFeedStateManager';
import { FeedErrorHandler } from '../../utils/feedErrorHandler';

interface FeedTab {
  key: FeedType;
  label: string;
  icon: string;
  activeIcon: string;
  description: string;
  requiresLocation?: boolean;
}

const FEED_TABS: FeedTab[] = [
  {
    key: 'nearby',
    label: 'Nearby',
    icon: 'location-outline',
    activeIcon: 'location',
    description: 'Food posts near you',
    requiresLocation: true,
  },
  {
    key: 'discovery',
    label: 'Discover',
    icon: 'compass-outline',
    activeIcon: 'compass',
    description: 'Trending & personalized',
  },
];

interface FeedTabNavigatorProps {
  onTabChange?: (feedType: FeedType) => void;
  showOfflineIndicator?: boolean;
}

export const FeedTabNavigator: React.FC<FeedTabNavigatorProps> = ({
  onTabChange,
  showOfflineIndicator = true,
}) => {
  const insets = useSafeAreaInsets();
  const { state: navState, switchToFeed, canAccessNearbyFeed } = useFeedNavigation();
  const { 
    state: feedState, 
    refreshCurrentFeed, 
    retryFailedOperation,
    clearError,
  } = useFeedStateManager();

  const handleTabPress = useCallback((feedType: FeedType) => {
    // Check if nearby feed is accessible
    if (feedType === 'nearby' && !canAccessNearbyFeed) {
      Alert.alert(
        'Location Required',
        'To view nearby posts, please enable location services in your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Settings', 
            onPress: () => {
              // This would open device settings
              // Linking.openSettings();
            }
          },
        ]
      );
      return;
    }

    switchToFeed(feedType);
    onTabChange?.(feedType);
  }, [canAccessNearbyFeed, switchToFeed, onTabChange]);

  const handleErrorPress = useCallback(() => {
    if (feedState.error) {
      FeedErrorHandler.showErrorAlert(
        feedState.error,
        retryFailedOperation,
        clearError
      );
    }
  }, [feedState.error, retryFailedOperation, clearError]);

  const renderTab = (tab: FeedTab) => {
    const isActive = navState.currentFeed === tab.key;
    const isDisabled = tab.requiresLocation && !canAccessNearbyFeed;
    
    return (
      <TouchableOpacity
        key={tab.key}
        style={[
          styles.tab,
          isActive && styles.tabActive,
          isDisabled && styles.tabDisabled,
        ]}
        onPress={() => handleTabPress(tab.key)}
        disabled={isDisabled}
        activeOpacity={0.7}
      >
        <View style={styles.tabIconContainer}>
          <Ionicons
            name={isActive ? tab.activeIcon as any : tab.icon as any}
            size={24}
            color={
              isDisabled 
                ? COLORS.textSecondary + '60'
                : isActive 
                ? COLORS.background 
                : COLORS.textSecondary
            }
          />
          {isDisabled && (
            <View style={styles.disabledOverlay}>
              <Ionicons name="lock-closed" size={12} color={COLORS.textSecondary} />
            </View>
          )}
        </View>
        
        <View style={styles.tabTextContainer}>
          <Text
            style={[
              styles.tabLabel,
              isActive && styles.tabLabelActive,
              isDisabled && styles.tabLabelDisabled,
            ]}
          >
            {tab.label}
          </Text>
          <Text
            style={[
              styles.tabDescription,
              isActive && styles.tabDescriptionActive,
              isDisabled && styles.tabDescriptionDisabled,
            ]}
          >
            {tab.description}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderStatusIndicator = () => {
    if (!showOfflineIndicator) return null;

    if (!feedState.isOnline) {
      return (
        <View style={styles.statusIndicator}>
          <Ionicons name="cloud-offline" size={16} color={COLORS.warning} />
          <Text style={styles.statusText}>Offline</Text>
        </View>
      );
    }

    if (feedState.error) {
      return (
        <TouchableOpacity 
          style={styles.statusIndicator}
          onPress={handleErrorPress}
          activeOpacity={0.7}
        >
          <Ionicons name="warning" size={16} color={COLORS.error} />
          <Text style={[styles.statusText, { color: COLORS.error }]}>Error</Text>
        </TouchableOpacity>
      );
    }

    if (feedState.isRefreshing) {
      return (
        <View style={styles.statusIndicator}>
          <Ionicons name="sync" size={16} color={COLORS.primary} />
          <Text style={[styles.statusText, { color: COLORS.primary }]}>Syncing</Text>
        </View>
      );
    }

    return null;
  };

  const renderRefreshButton = () => {
    if (!feedState.isOnline) return null;

    return (
      <TouchableOpacity
        style={styles.refreshButton}
        onPress={refreshCurrentFeed}
        disabled={feedState.isRefreshing}
        activeOpacity={0.7}
      >
        <Ionicons 
          name="refresh" 
          size={20} 
          color={feedState.isRefreshing ? COLORS.textSecondary : COLORS.primary} 
        />
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>FoodLoop</Text>
          {renderStatusIndicator()}
        </View>
        
        <View style={styles.headerRight}>
          {renderRefreshButton()}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsContainer}
        style={styles.tabsScrollView}
      >
        {FEED_TABS.map(renderTab)}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
    marginRight: SPACING.md,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
  },
  statusText: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    marginLeft: SPACING.xs,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  refreshButton: {
    padding: SPACING.sm,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
  },
  tabsScrollView: {
    flexGrow: 0,
  },
  tabsContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    marginRight: SPACING.md,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    minWidth: 160,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabDisabled: {
    opacity: 0.6,
  },
  tabIconContainer: {
    position: 'relative',
    marginRight: SPACING.md,
  },
  disabledOverlay: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 2,
  },
  tabTextContainer: {
    flex: 1,
  },
  tabLabel: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginBottom: 2,
  },
  tabLabelActive: {
    color: COLORS.background,
  },
  tabLabelDisabled: {
    color: COLORS.textSecondary,
  },
  tabDescription: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
  },
  tabDescriptionActive: {
    color: COLORS.background + 'CC',
  },
  tabDescriptionDisabled: {
    color: COLORS.textSecondary + '80',
  },
});

export default FeedTabNavigator;