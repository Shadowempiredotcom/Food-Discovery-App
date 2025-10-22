import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Notifications from 'expo-notifications';
import { NotificationService, NotificationData } from '../services/notificationService';
import { useAuth } from './useAuth';

export interface NotificationSettings {
  likes: boolean;
  comments: boolean;
  follows: boolean;
  new_posts: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  digest_enabled: boolean;
  digest_frequency: 'daily' | 'weekly';
  digest_time: string;
  batch_similar: boolean;
  max_per_hour: number;
}

export interface NotificationState {
  isInitialized: boolean;
  hasPermission: boolean;
  pushToken: string | null;
  settings: NotificationSettings | null;
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
}

export interface UseNotificationsReturn {
  state: NotificationState;
  requestPermissions: () => Promise<boolean>;
  registerDevice: () => Promise<boolean>;
  unregisterDevice: () => Promise<boolean>;
  updateSettings: (settings: Partial<NotificationSettings>) => Promise<boolean>;
  clearAllNotifications: () => Promise<void>;
  setBadgeCount: (count: number) => Promise<void>;
  refreshSettings: () => Promise<void>;
  clearError: () => void;
}

export const useNotifications = (): UseNotificationsReturn => {
  const { user } = useAuth();
  const [state, setState] = useState<NotificationState>({
    isInitialized: false,
    hasPermission: false,
    pushToken: null,
    settings: null,
    unreadCount: 0,
    isLoading: false,
    error: null,
  });

  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();

  const setLoading = useCallback((isLoading: boolean) => {
    setState(prev => ({ ...prev, isLoading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error, isLoading: false }));
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Initialize notification service
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        setLoading(true);
        clearError();

        await NotificationService.initialize();
        
        setState(prev => ({
          ...prev,
          isInitialized: true,
          isLoading: false,
        }));
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to initialize notifications';
        setError(errorMessage);
      }
    };

    initializeNotifications();
  }, [setLoading, setError, clearError]);

  // Set up notification listeners
  useEffect(() => {
    if (!state.isInitialized) return;

    // Listen for notifications received while app is running
    notificationListener.current = Notifications.addNotificationReceivedListener(
      NotificationService.handleNotificationReceived
    );

    // Listen for user tapping on notifications
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      NotificationService.handleNotificationResponse
    );

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [state.isInitialized]);

  // Handle app state changes
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && user) {
        // App became active, refresh settings and clear badge
        refreshSettings();
        setBadgeCount(0);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [user]);

  // Load user settings when user changes
  useEffect(() => {
    if (user) {
      refreshSettings();
      registerDevice();
    } else {
      // Clear state when user logs out
      setState(prev => ({
        ...prev,
        hasPermission: false,
        pushToken: null,
        settings: null,
        unreadCount: 0,
      }));
    }
  }, [user]);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    try {
      setLoading(true);
      clearError();

      const hasPermission = await NotificationService.requestPermissions();
      
      setState(prev => ({
        ...prev,
        hasPermission,
        isLoading: false,
      }));

      return hasPermission;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to request permissions';
      setError(errorMessage);
      return false;
    }
  }, [setLoading, setError, clearError]);

  const registerDevice = useCallback(async (): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setLoading(true);
      clearError();

      const success = await NotificationService.registerDeviceToken(user.id);
      
      if (success) {
        const pushToken = await NotificationService.getPushToken();
        setState(prev => ({
          ...prev,
          hasPermission: true,
          pushToken,
          isLoading: false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
        }));
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to register device';
      setError(errorMessage);
      return false;
    }
  }, [user, setLoading, setError, clearError]);

  const unregisterDevice = useCallback(async (): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setLoading(true);
      clearError();

      const success = await NotificationService.unregisterDeviceToken(user.id);
      
      setState(prev => ({
        ...prev,
        hasPermission: false,
        pushToken: null,
        isLoading: false,
      }));

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to unregister device';
      setError(errorMessage);
      return false;
    }
  }, [user, setLoading, setError, clearError]);

  const updateSettings = useCallback(async (
    newSettings: Partial<NotificationSettings>
  ): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setLoading(true);
      clearError();

      const currentSettings = state.settings || {
        likes: true,
        comments: true,
        follows: true,
        new_posts: true,
        quiet_hours_enabled: false,
        quiet_hours_start: '22:00',
        quiet_hours_end: '08:00',
        digest_enabled: false,
        digest_frequency: 'daily' as const,
        digest_time: '09:00',
        batch_similar: true,
        max_per_hour: 10,
      };

      const updatedSettings = { ...currentSettings, ...newSettings };
      const success = await NotificationService.updateNotificationSettings(user.id, updatedSettings);
      
      if (success) {
        setState(prev => ({
          ...prev,
          settings: updatedSettings,
          isLoading: false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
        }));
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update settings';
      setError(errorMessage);
      return false;
    }
  }, [user, state.settings, setLoading, setError, clearError]);

  const refreshSettings = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      const settings = await NotificationService.getNotificationSettings(user.id);
      
      setState(prev => ({
        ...prev,
        settings,
      }));
    } catch (error) {
      console.error('Error refreshing notification settings:', error);
    }
  }, [user]);

  const clearAllNotifications = useCallback(async (): Promise<void> => {
    try {
      await NotificationService.clearAllNotifications();
      setState(prev => ({ ...prev, unreadCount: 0 }));
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  }, []);

  const setBadgeCount = useCallback(async (count: number): Promise<void> => {
    try {
      await NotificationService.setBadgeCount(count);
      setState(prev => ({ ...prev, unreadCount: count }));
    } catch (error) {
      console.error('Error setting badge count:', error);
    }
  }, []);

  return {
    state,
    requestPermissions,
    registerDevice,
    unregisterDevice,
    updateSettings,
    clearAllNotifications,
    setBadgeCount,
    refreshSettings,
    clearError,
  };
};

export default useNotifications;