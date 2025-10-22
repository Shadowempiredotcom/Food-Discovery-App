import React, { createContext, useContext, useEffect } from 'react';
import { useNotifications, UseNotificationsReturn } from '../hooks/useNotifications';
import { useAuth } from '../hooks/useAuth';

interface NotificationContextType extends UseNotificationsReturn {
  // Additional context-specific methods can be added here
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const notifications = useNotifications();

  // Auto-register device when user logs in and has permissions
  useEffect(() => {
    if (user && notifications.state.isInitialized && !notifications.state.pushToken) {
      const autoRegister = async () => {
        const hasPermission = await notifications.requestPermissions();
        if (hasPermission) {
          await notifications.registerDevice();
        }
      };

      autoRegister();
    }
  }, [user, notifications.state.isInitialized, notifications.state.pushToken]);

  // Auto-unregister when user logs out
  useEffect(() => {
    if (!user && notifications.state.pushToken) {
      notifications.unregisterDevice();
    }
  }, [user, notifications.state.pushToken]);

  const contextValue: NotificationContextType = {
    ...notifications,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotificationContext = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotificationContext must be used within a NotificationProvider');
  }
  return context;
};

export default NotificationContext;