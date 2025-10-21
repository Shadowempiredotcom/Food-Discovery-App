import { LocationService } from '../locationService';
import * as Location from 'expo-location';

// Mock expo-location
jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
  geocodeAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  Accuracy: {
    Balanced: 4,
  },
}));

const mockLocation = Location as jest.Mocked<typeof Location>;

describe('LocationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requestPermissions', () => {
    it('should return true if permissions are already granted', async () => {
      mockLocation.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
        canAskAgain: true,
        granted: true,
        expires: 'never',
      });

      const result = await LocationService.requestPermissions();

      expect(result.data).toBe(true);
      expect(result.message).toBe('Location permissions already granted');
    });

    it('should request permissions if not granted', async () => {
      mockLocation.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'denied',
        canAskAgain: true,
        granted: false,
        expires: 'never',
      });

      mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
        canAskAgain: true,
        granted: true,
        expires: 'never',
      });

      const result = await LocationService.requestPermissions();

      expect(result.data).toBe(true);
      expect(result.message).toBe('Location permissions granted');
    });

    it('should handle permanently denied permissions', async () => {
      mockLocation.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'denied',
        canAskAgain: false,
        granted: false,
        expires: 'never',
      });

      mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({
        status: 'denied',
        canAskAgain: false,
        granted: false,
        expires: 'never',
      });

      const result = await LocationService.requestPermissions();

      expect(result.data).toBe(false);
      expect(result.error).toBe('Location permissions permanently denied. Please enable in device settings.');
    });
  });

  describe('getCurrentLocation', () => {
    it('should get current location successfully', async () => {
      const mockLocationData = {
        coords: {
          latitude: 37.7749,
          longitude: -122.4194,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      };

      mockLocation.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
        canAskAgain: true,
        granted: true,
        expires: 'never',
      });

      mockLocation.getCurrentPositionAsync.mockResolvedValue(mockLocationData);

      const result = await LocationService.getCurrentLocation();

      expect(result.data).toBeDefined();
      expect(result.data?.coords.latitude).toBe(37.7749);
      expect(result.data?.coords.longitude).toBe(-122.4194);
      expect(result.data?.isHighAccuracy).toBe(true);
    });

    it('should handle permission denied', async () => {
      mockLocation.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'denied',
        canAskAgain: true,
        granted: false,
        expires: 'never',
      });

      mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({
        status: 'denied',
        canAskAgain: true,
        granted: false,
        expires: 'never',
      });

      const result = await LocationService.getCurrentLocation();

      expect(result.data).toBe(null);
      expect(result.error).toBe('Location permissions are required to show nearby food posts.');
    });
  });

  describe('calculateDistance', () => {
    it('should calculate distance between two points correctly', () => {
      // Distance between San Francisco and Los Angeles (approximately 559 km)
      const distance = LocationService.calculateDistance(
        37.7749, -122.4194, // San Francisco
        34.0522, -118.2437  // Los Angeles
      );

      expect(distance).toBeCloseTo(559, 0); // Within 1 km accuracy
    });

    it('should return 0 for same coordinates', () => {
      const distance = LocationService.calculateDistance(
        37.7749, -122.4194,
        37.7749, -122.4194
      );

      expect(distance).toBe(0);
    });
  });

  describe('isWithinRadius', () => {
    it('should return true for points within radius', () => {
      const isWithin = LocationService.isWithinRadius(
        37.7749, -122.4194, // Center point
        37.7849, -122.4094, // Point ~1.5 km away
        5 // 5 km radius
      );

      expect(isWithin).toBe(true);
    });

    it('should return false for points outside radius', () => {
      const isWithin = LocationService.isWithinRadius(
        37.7749, -122.4194, // San Francisco
        34.0522, -118.2437,  // Los Angeles
        100 // 100 km radius
      );

      expect(isWithin).toBe(false);
    });
  });

  describe('getAddressFromCoordinates', () => {
    it('should get address from coordinates successfully', async () => {
      const mockAddress = [{
        name: 'Golden Gate Bridge',
        street: 'Golden Gate Bridge',
        city: 'San Francisco',
        region: 'CA',
        country: 'United States',
        postalCode: '94129',
        isoCountryCode: 'US',
      }];

      mockLocation.reverseGeocodeAsync.mockResolvedValue(mockAddress);

      const result = await LocationService.getAddressFromCoordinates(37.8199, -122.4783);

      expect(result.data).toBe('Golden Gate Bridge, Golden Gate Bridge, San Francisco, CA, United States');
      expect(result.message).toBe('Address retrieved successfully');
    });

    it('should handle no address found', async () => {
      mockLocation.reverseGeocodeAsync.mockResolvedValue([]);

      const result = await LocationService.getAddressFromCoordinates(0, 0);

      expect(result.data).toBe(null);
      expect(result.error).toBe('No address found for these coordinates');
    });
  });

  describe('getCoordinatesFromAddress', () => {
    it('should get coordinates from address successfully', async () => {
      const mockCoordinates = [{
        latitude: 37.7749,
        longitude: -122.4194,
        accuracy: 10,
        altitude: null,
      }];

      mockLocation.geocodeAsync.mockResolvedValue(mockCoordinates);

      const result = await LocationService.getCoordinatesFromAddress('San Francisco, CA');

      expect(result.data).toEqual({
        latitude: 37.7749,
        longitude: -122.4194,
      });
      expect(result.message).toBe('Coordinates retrieved successfully');
    });

    it('should handle no coordinates found', async () => {
      mockLocation.geocodeAsync.mockResolvedValue([]);

      const result = await LocationService.getCoordinatesFromAddress('Invalid Address');

      expect(result.data).toBe(null);
      expect(result.error).toBe('No coordinates found for this address');
    });
  });

  describe('validateLocationAccuracy', () => {
    it('should validate high accuracy location', () => {
      const mockLocation = {
        coords: {
          latitude: 37.7749,
          longitude: -122.4194,
          accuracy: 5,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      };

      const result = LocationService.validateLocationAccuracy(mockLocation);

      expect(result.isValid).toBe(true);
      expect(result.accuracy).toBe(5);
      expect(result.message).toContain('Location accuracy is good');
    });

    it('should validate low accuracy location', () => {
      const mockLocation = {
        coords: {
          latitude: 37.7749,
          longitude: -122.4194,
          accuracy: 200,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      };

      const result = LocationService.validateLocationAccuracy(mockLocation);

      expect(result.isValid).toBe(false);
      expect(result.accuracy).toBe(200);
      expect(result.message).toContain('Location accuracy is low');
    });
  });

  describe('formatDistance', () => {
    it('should format distance in meters for short distances', () => {
      const formatted = LocationService.formatDistance(0.5);
      expect(formatted).toBe('500m');
    });

    it('should format distance in kilometers with decimal for medium distances', () => {
      const formatted = LocationService.formatDistance(2.3);
      expect(formatted).toBe('2.3km');
    });

    it('should format distance in rounded kilometers for long distances', () => {
      const formatted = LocationService.formatDistance(15.7);
      expect(formatted).toBe('16km');
    });
  });

  describe('hasSignificantLocationChange', () => {
    it('should detect significant location change', () => {
      const oldLocation = {
        coords: {
          latitude: 37.7749,
          longitude: -122.4194,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now() - 60000,
      };

      const newLocation = {
        coords: {
          latitude: 37.7849, // ~1.1 km north
          longitude: -122.4194,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      };

      const hasChanged = LocationService.hasSignificantLocationChange(
        oldLocation,
        newLocation,
        1 // 1 km threshold
      );

      expect(hasChanged).toBe(true);
    });

    it('should not detect insignificant location change', () => {
      const oldLocation = {
        coords: {
          latitude: 37.7749,
          longitude: -122.4194,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now() - 60000,
      };

      const newLocation = {
        coords: {
          latitude: 37.7750, // ~100m north
          longitude: -122.4194,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      };

      const hasChanged = LocationService.hasSignificantLocationChange(
        oldLocation,
        newLocation,
        1 // 1 km threshold
      );

      expect(hasChanged).toBe(false);
    });
  });

  describe('isLocationEnabled', () => {
    it('should return true when location services are enabled', async () => {
      mockLocation.hasServicesEnabledAsync.mockResolvedValue(true);

      const result = await LocationService.isLocationEnabled();

      expect(result).toBe(true);
    });

    it('should return false when location services are disabled', async () => {
      mockLocation.hasServicesEnabledAsync.mockResolvedValue(false);

      const result = await LocationService.isLocationEnabled();

      expect(result).toBe(false);
    });

    it('should handle errors gracefully', async () => {
      mockLocation.hasServicesEnabledAsync.mockRejectedValue(new Error('Service error'));

      const result = await LocationService.isLocationEnabled();

      expect(result).toBe(false);
    });
  });
});