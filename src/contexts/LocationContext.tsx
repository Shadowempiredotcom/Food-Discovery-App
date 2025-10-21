import React, { createContext, useContext, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { LocationService } from '@/services/locationService';
import { LocationPermission } from '@/types';
import { LOCATION_CONFIG } from '@/constants';

interface LocationContextType {
  location: Location.LocationObject | null;
  permission: LocationPermission;
  isLoading: boolean;
  requestPermission: () => Promise<boolean>;
  getCurrentLocation: () => Promise<Location.LocationObject | null>;
  watchLocation: () => void;
  stopWatching: () => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [permission, setPermission] = useState<LocationPermission>({ granted: false });
  const [isLoading, setIsLoading] = useState(true);
  const [watchSubscription, setWatchSubscription] = useState<Location.LocationSubscription | null>(null);

  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    try {
      const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
      const granted = status === 'granted';
      
      setPermission({
        granted,
        canAskAgain,
        accuracy: granted ? 'high' : undefined,
      });

      if (granted) {
        getCurrentLocation();
      }
    } catch (error) {
      console.error('Error checking location permissions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    try {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      const granted = status === 'granted';
      
      setPermission({
        granted,
        canAskAgain,
        accuracy: granted ? 'high' : undefined,
      });

      if (granted) {
        getCurrentLocation();
      }

      return granted;
    } catch (error) {
      console.error('Error requesting location permission:', error);
      return false;
    }
  };

  const getCurrentLocation = async (): Promise<Location.LocationObject | null> => {
    try {
      if (!permission.granted) {
        return null;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocation(currentLocation);
      return currentLocation;
    } catch (error) {
      console.error('Error getting current location:', error);
      return null;
    }
  };

  const watchLocation = async () => {
    try {
      if (!permission.granted || watchSubscription) {
        return;
      }

      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 30000, // 30 seconds
          distanceInterval: 100, // 100 meters
        },
        (newLocation) => {
          setLocation(newLocation);
        }
      );

      setWatchSubscription(subscription);
    } catch (error) {
      console.error('Error watching location:', error);
    }
  };

  const stopWatching = () => {
    if (watchSubscription) {
      watchSubscription.remove();
      setWatchSubscription(null);
    }
  };

  const value = {
    location,
    permission,
    isLoading,
    requestPermission,
    getCurrentLocation,
    watchLocation,
    stopWatching,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}