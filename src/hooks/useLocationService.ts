import { useState, useEffect, useCallback, useRef } from 'react';
import * as Location from 'expo-location';
import { LocationService } from '@/services/locationService';
import { LocationTag } from '@/types';
import { LOCATION_CONFIG } from '@/constants';

/**
 * Hook for managing current location
 */
export function useCurrentLocation() {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const getCurrentLocation = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await LocationService.getCurrentLocation();
      
      if (result.data) {
        setLocation(result.data);
        setHasPermission(true);
      } else {
        setError(result.error || 'Failed to get location');
        setHasPermission(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      setHasPermission(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const requestPermissions = useCallback(async () => {
    const result = await LocationService.requestPermissions();
    setHasPermission(result.data || false);
    
    if (result.data) {
      getCurrentLocation();
    } else {
      setError(result.error || 'Permission denied');
    }
  }, [getCurrentLocation]);

  useEffect(() => {
    // Check if we already have a cached location
    const cachedLocation = LocationService.getLastKnownLocation();
    if (cachedLocation) {
      setLocation(cachedLocation);
    }

    // Check permissions on mount
    Location.getForegroundPermissionsAsync().then(({ status }) => {
      const granted = status === 'granted';
      setHasPermission(granted);
      
      if (granted && !cachedLocation) {
        getCurrentLocation();
      }
    });
  }, [getCurrentLocation]);

  return {
    location,
    isLoading,
    error,
    hasPermission,
    getCurrentLocation,
    requestPermissions,
    clearError: () => setError(null),
  };
}

/**
 * Hook for location tracking with automatic updates
 */
export function useLocationTracking(options?: {
  enabled?: boolean;
  accuracy?: Location.Accuracy;
  timeInterval?: number;
  distanceInterval?: number;
}) {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trackingRef = useRef<boolean>(false);

  const startTracking = useCallback(async () => {
    if (trackingRef.current) return;

    setError(null);
    trackingRef.current = true;

    try {
      const result = await LocationService.startLocationTracking(
        (newLocation) => {
          setLocation(newLocation);
        },
        options
      );

      if (result.data) {
        setIsTracking(true);
      } else {
        setError(result.error || 'Failed to start tracking');
        trackingRef.current = false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      trackingRef.current = false;
    }
  }, [options]);

  const stopTracking = useCallback(async () => {
    if (!trackingRef.current) return;

    await LocationService.stopLocationTracking();
    setIsTracking(false);
    trackingRef.current = false;
  }, []);

  useEffect(() => {
    if (options?.enabled) {
      startTracking();
    } else {
      stopTracking();
    }

    return () => {
      if (trackingRef.current) {
        stopTracking();
      }
    };
  }, [options?.enabled, startTracking, stopTracking]);

  return {
    location,
    isTracking,
    error,
    startTracking,
    stopTracking,
    clearError: () => setError(null),
  };
}

/**
 * Hook for creating location tags
 */
export function useLocationTag() {
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createLocationTag = useCallback(async (includeAddress: boolean = true): Promise<LocationTag | null> => {
    setIsCreating(true);
    setError(null);

    try {
      const result = await LocationService.createLocationTag(includeAddress);
      
      if (result.data) {
        return result.data;
      } else {
        setError(result.error || 'Failed to create location tag');
        return null;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      return null;
    } finally {
      setIsCreating(false);
    }
  }, []);

  return {
    createLocationTag,
    isCreating,
    error,
    clearError: () => setError(null),
  };
}

/**
 * Hook for distance calculations and nearby filtering
 */
export function useLocationUtils() {
  const calculateDistance = useCallback(
    (lat1: number, lon1: number, lat2: number, lon2: number): number => {
      return LocationService.calculateDistance(lat1, lon1, lat2, lon2);
    },
    []
  );

  const isWithinRadius = useCallback(
    (
      centerLat: number,
      centerLon: number,
      targetLat: number,
      targetLon: number,
      radiusKm: number = LOCATION_CONFIG.DEFAULT_RADIUS_KM
    ): boolean => {
      return LocationService.isWithinRadius(centerLat, centerLon, targetLat, targetLon, radiusKm);
    },
    []
  );

  const formatDistance = useCallback((distanceKm: number): string => {
    return LocationService.formatDistance(distanceKm);
  }, []);

  const filterNearbyItems = useCallback(
    <T extends { latitude?: number; longitude?: number }>(
      items: T[],
      userLocation: { latitude: number; longitude: number },
      radiusKm: number = LOCATION_CONFIG.DEFAULT_RADIUS_KM
    ): (T & { distance: number })[] => {
      return items
        .filter(item => item.latitude && item.longitude)
        .map(item => ({
          ...item,
          distance: calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            item.latitude!,
            item.longitude!
          ),
        }))
        .filter(item => item.distance <= radiusKm)
        .sort((a, b) => a.distance - b.distance);
    },
    [calculateDistance]
  );

  return {
    calculateDistance,
    isWithinRadius,
    formatDistance,
    filterNearbyItems,
  };
}

/**
 * Hook for address/coordinate conversion
 */
export function useGeocoding() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getAddressFromCoordinates = useCallback(async (
    latitude: number,
    longitude: number
  ): Promise<string | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await LocationService.getAddressFromCoordinates(latitude, longitude);
      
      if (result.data) {
        return result.data;
      } else {
        setError(result.error || 'Failed to get address');
        return null;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getCoordinatesFromAddress = useCallback(async (
    address: string
  ): Promise<{ latitude: number; longitude: number } | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await LocationService.getCoordinatesFromAddress(address);
      
      if (result.data) {
        return result.data;
      } else {
        setError(result.error || 'Failed to get coordinates');
        return null;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    getAddressFromCoordinates,
    getCoordinatesFromAddress,
    isLoading,
    error,
    clearError: () => setError(null),
  };
}

/**
 * Hook for location permissions management
 */
export function useLocationPermissions() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);

  const checkPermissions = useCallback(async () => {
    try {
      const { status, canAskAgain: canAsk } = await Location.getForegroundPermissionsAsync();
      setHasPermission(status === 'granted');
      setCanAskAgain(canAsk);
    } catch (error) {
      console.error('Error checking permissions:', error);
      setHasPermission(false);
    }
  }, []);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    setIsRequesting(true);

    try {
      const result = await LocationService.requestPermissions();
      const granted = result.data || false;
      
      setHasPermission(granted);
      
      if (!granted) {
        // Check if we can ask again
        const { canAskAgain: canAsk } = await Location.getForegroundPermissionsAsync();
        setCanAskAgain(canAsk);
      }

      return granted;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      setHasPermission(false);
      return false;
    } finally {
      setIsRequesting(false);
    }
  }, []);

  const showSettingsPrompt = useCallback(() => {
    LocationService.showLocationSettingsPrompt();
  }, []);

  useEffect(() => {
    checkPermissions();
  }, [checkPermissions]);

  return {
    hasPermission,
    isRequesting,
    canAskAgain,
    requestPermissions,
    checkPermissions,
    showSettingsPrompt,
  };
}

/**
 * Hook for detecting significant location changes
 */
export function useLocationChangeDetection(thresholdKm: number = 1) {
  const [previousLocation, setPreviousLocation] = useState<Location.LocationObject | null>(null);
  const [hasSignificantChange, setHasSignificantChange] = useState(false);

  const checkLocationChange = useCallback((newLocation: Location.LocationObject) => {
    if (!previousLocation) {
      setPreviousLocation(newLocation);
      setHasSignificantChange(false);
      return false;
    }

    const hasChanged = LocationService.hasSignificantLocationChange(
      previousLocation,
      newLocation,
      thresholdKm
    );

    setHasSignificantChange(hasChanged);
    
    if (hasChanged) {
      setPreviousLocation(newLocation);
    }

    return hasChanged;
  }, [previousLocation, thresholdKm]);

  const resetChangeDetection = useCallback(() => {
    setPreviousLocation(null);
    setHasSignificantChange(false);
  }, []);

  return {
    hasSignificantChange,
    checkLocationChange,
    resetChangeDetection,
    previousLocation,
  };
}