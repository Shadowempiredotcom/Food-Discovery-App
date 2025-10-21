import * as Location from 'expo-location';
import { Alert } from 'react-native';
import { LocationTag } from '@/types';
import { LOCATION_CONFIG } from '@/constants';

export interface LocationServiceResult<T> {
  data: T | null;
  error?: string;
  message?: string;
}

export interface LocationAccuracy {
  accuracy: number;
  timestamp: number;
  isHighAccuracy: boolean;
}

export interface NearbySearchOptions {
  latitude: number;
  longitude: number;
  radius: number; // in kilometers
  limit?: number;
  offset?: number;
}

export class LocationService {
  private static watchId: Location.LocationSubscription | null = null;
  private static lastKnownLocation: Location.LocationObject | null = null;
  private static locationUpdateCallbacks: ((location: Location.LocationObject) => void)[] = [];

  /**
   * Request location permissions with user-friendly messaging
   */
  static async requestPermissions(): Promise<LocationServiceResult<boolean>> {
    try {
      // Check current permission status
      const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
      
      if (existingStatus === 'granted') {
        return {
          data: true,
          message: 'Location permissions already granted',
        };
      }

      // Request permissions with custom messaging
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      
      if (status === 'granted') {
        return {
          data: true,
          message: 'Location permissions granted',
        };
      }

      // Handle different rejection scenarios
      if (!canAskAgain) {
        return {
          data: false,
          error: 'Location permissions permanently denied. Please enable in device settings.',
        };
      }

      return {
        data: false,
        error: 'Location permissions are required to show nearby food posts.',
      };
    } catch (error) {
      return {
        data: false,
        error: error instanceof Error ? error.message : 'Failed to request location permissions',
      };
    }
  }

  /**
   * Get current location with accuracy validation
   */
  static async getCurrentLocation(): Promise<LocationServiceResult<Location.LocationObject & LocationAccuracy>> {
    try {
      // Check permissions first
      const permissionResult = await this.requestPermissions();
      if (!permissionResult.data) {
        return {
          data: null,
          error: permissionResult.error,
        };
      }

      // Get current position with high accuracy
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      // Validate accuracy
      const accuracy = location.coords.accuracy || 0;
      const isHighAccuracy = accuracy <= LOCATION_CONFIG.LOCATION_ACCURACY;

      const result = {
        ...location,
        accuracy,
        timestamp: location.timestamp,
        isHighAccuracy,
      };

      // Cache the location
      this.lastKnownLocation = location;

      return {
        data: result,
        message: isHighAccuracy ? 'High accuracy location obtained' : 'Location obtained with lower accuracy',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Failed to get current location',
      };
    }
  }

  /**
   * Start watching location changes
   */
  static async startLocationTracking(
    callback: (location: Location.LocationObject) => void,
    options?: {
      accuracy?: Location.Accuracy;
      timeInterval?: number;
      distanceInterval?: number;
    }
  ): Promise<LocationServiceResult<boolean>> {
    try {
      // Check permissions
      const permissionResult = await this.requestPermissions();
      if (!permissionResult.data) {
        return {
          data: false,
          error: permissionResult.error,
        };
      }

      // Stop existing tracking
      if (this.watchId) {
        await this.stopLocationTracking();
      }

      // Add callback to list
      this.locationUpdateCallbacks.push(callback);

      // Start watching location
      this.watchId = await Location.watchPositionAsync(
        {
          accuracy: options?.accuracy || Location.Accuracy.Balanced,
          timeInterval: options?.timeInterval || 30000, // 30 seconds
          distanceInterval: options?.distanceInterval || 100, // 100 meters
        },
        (location) => {
          this.lastKnownLocation = location;
          // Notify all callbacks
          this.locationUpdateCallbacks.forEach(cb => cb(location));
        }
      );

      return {
        data: true,
        message: 'Location tracking started',
      };
    } catch (error) {
      return {
        data: false,
        error: error instanceof Error ? error.message : 'Failed to start location tracking',
      };
    }
  }

  /**
   * Stop location tracking
   */
  static async stopLocationTracking(): Promise<void> {
    if (this.watchId) {
      this.watchId.remove();
      this.watchId = null;
    }
    this.locationUpdateCallbacks = [];
  }

  /**
   * Get last known location
   */
  static getLastKnownLocation(): Location.LocationObject | null {
    return this.lastKnownLocation;
  }

  /**
   * Calculate distance between two coordinates in kilometers
   */
  static calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Check if a location is within a specified radius
   */
  static isWithinRadius(
    centerLat: number,
    centerLon: number,
    targetLat: number,
    targetLon: number,
    radiusKm: number
  ): boolean {
    const distance = this.calculateDistance(centerLat, centerLon, targetLat, targetLon);
    return distance <= radiusKm;
  }

  /**
   * Get address from coordinates (reverse geocoding)
   */
  static async getAddressFromCoordinates(
    latitude: number,
    longitude: number
  ): Promise<LocationServiceResult<string>> {
    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (addresses.length === 0) {
        return {
          data: null,
          error: 'No address found for these coordinates',
        };
      }

      const address = addresses[0];
      const formattedAddress = [
        address.name,
        address.street,
        address.city,
        address.region,
        address.country,
      ]
        .filter(Boolean)
        .join(', ');

      return {
        data: formattedAddress || 'Unknown location',
        message: 'Address retrieved successfully',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Failed to get address',
      };
    }
  }

  /**
   * Get coordinates from address (geocoding)
   */
  static async getCoordinatesFromAddress(
    address: string
  ): Promise<LocationServiceResult<{ latitude: number; longitude: number }>> {
    try {
      const locations = await Location.geocodeAsync(address);

      if (locations.length === 0) {
        return {
          data: null,
          error: 'No coordinates found for this address',
        };
      }

      const location = locations[0];
      return {
        data: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        message: 'Coordinates retrieved successfully',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Failed to get coordinates',
      };
    }
  }

  /**
   * Create a location tag from current position
   */
  static async createLocationTag(
    includeAddress: boolean = true
  ): Promise<LocationServiceResult<LocationTag>> {
    try {
      const locationResult = await this.getCurrentLocation();
      
      if (!locationResult.data) {
        return {
          data: null,
          error: locationResult.error,
        };
      }

      const { latitude, longitude } = locationResult.data.coords;
      
      let address: string | undefined;
      if (includeAddress) {
        const addressResult = await this.getAddressFromCoordinates(latitude, longitude);
        address = addressResult.data || undefined;
      }

      const locationTag: LocationTag = {
        latitude,
        longitude,
        address,
      };

      return {
        data: locationTag,
        message: 'Location tag created successfully',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'Failed to create location tag',
      };
    }
  }

  /**
   * Validate location accuracy
   */
  static validateLocationAccuracy(location: Location.LocationObject): {
    isValid: boolean;
    accuracy: number;
    message: string;
  } {
    const accuracy = location.coords.accuracy || 0;
    const isValid = accuracy <= LOCATION_CONFIG.LOCATION_ACCURACY;

    return {
      isValid,
      accuracy,
      message: isValid 
        ? `Location accuracy is good (${Math.round(accuracy)}m)`
        : `Location accuracy is low (${Math.round(accuracy)}m). Consider moving to an open area.`,
    };
  }

  /**
   * Check if location services are enabled
   */
  static async isLocationEnabled(): Promise<boolean> {
    try {
      return await Location.hasServicesEnabledAsync();
    } catch (error) {
      console.error('Error checking location services:', error);
      return false;
    }
  }

  /**
   * Show location settings prompt
   */
  static showLocationSettingsPrompt(): void {
    Alert.alert(
      'Location Services Required',
      'FoodLoop needs location access to show you nearby food posts. Please enable location services in your device settings.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Open Settings',
          onPress: () => {
            // On iOS, this will open the app settings
            // On Android, this will open location settings
            Location.requestForegroundPermissionsAsync();
          },
        },
      ]
    );
  }

  /**
   * Format distance for display
   */
  static formatDistance(distanceKm: number): string {
    if (distanceKm < 1) {
      return `${Math.round(distanceKm * 1000)}m`;
    } else if (distanceKm < 10) {
      return `${distanceKm.toFixed(1)}km`;
    } else {
      return `${Math.round(distanceKm)}km`;
    }
  }

  /**
   * Get location update frequency based on user movement
   */
  static getAdaptiveUpdateInterval(speed: number): number {
    // Adjust update frequency based on movement speed
    if (speed < 1) { // Stationary or walking slowly
      return 60000; // 1 minute
    } else if (speed < 5) { // Walking/cycling
      return 30000; // 30 seconds
    } else { // Driving
      return 10000; // 10 seconds
    }
  }

  /**
   * Check if significant location change occurred
   */
  static hasSignificantLocationChange(
    oldLocation: Location.LocationObject,
    newLocation: Location.LocationObject,
    thresholdKm: number = 1
  ): boolean {
    const distance = this.calculateDistance(
      oldLocation.coords.latitude,
      oldLocation.coords.longitude,
      newLocation.coords.latitude,
      newLocation.coords.longitude
    );
    
    return distance >= thresholdKm;
  }

  /**
   * Private helper methods
   */
  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}

export default LocationService;