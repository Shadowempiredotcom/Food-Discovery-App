import { LocationUtils, LocationPrivacySettings } from '../locationUtils';

describe('LocationUtils', () => {
  describe('getBoundingBox', () => {
    it('should calculate bounding box correctly', () => {
      const bounds = LocationUtils.getBoundingBox(37.7749, -122.4194, 10); // 10km radius

      expect(bounds.northEast.latitude).toBeGreaterThan(37.7749);
      expect(bounds.northEast.longitude).toBeGreaterThan(-122.4194);
      expect(bounds.southWest.latitude).toBeLessThan(37.7749);
      expect(bounds.southWest.longitude).toBeLessThan(-122.4194);
    });
  });

  describe('isWithinBounds', () => {
    it('should return true for point within bounds', () => {
      const bounds = {
        northEast: { latitude: 38, longitude: -122 },
        southWest: { latitude: 37, longitude: -123 },
      };

      const point = { latitude: 37.5, longitude: -122.5 };

      expect(LocationUtils.isWithinBounds(point, bounds)).toBe(true);
    });

    it('should return false for point outside bounds', () => {
      const bounds = {
        northEast: { latitude: 38, longitude: -122 },
        southWest: { latitude: 37, longitude: -123 },
      };

      const point = { latitude: 39, longitude: -122.5 };

      expect(LocationUtils.isWithinBounds(point, bounds)).toBe(false);
    });
  });

  describe('getBoundsCenter', () => {
    it('should calculate center of bounds correctly', () => {
      const bounds = {
        northEast: { latitude: 38, longitude: -122 },
        southWest: { latitude: 36, longitude: -124 },
      };

      const center = LocationUtils.getBoundsCenter(bounds);

      expect(center.latitude).toBe(37);
      expect(center.longitude).toBe(-123);
    });
  });

  describe('formatCoordinates', () => {
    it('should format positive coordinates correctly', () => {
      const formatted = LocationUtils.formatCoordinates(37.7749, -122.4194, 2);
      expect(formatted).toBe('37.77°N, 122.42°W');
    });

    it('should format negative coordinates correctly', () => {
      const formatted = LocationUtils.formatCoordinates(-33.8688, 151.2093, 2);
      expect(formatted).toBe('33.87°S, 151.21°E');
    });
  });

  describe('getApproximateLocation', () => {
    it('should reduce location precision', () => {
      const approximate = LocationUtils.getApproximateLocation(37.7749295, -122.4194155, 1);

      // Should be less precise than original
      expect(approximate.latitude).not.toBe(37.7749295);
      expect(approximate.longitude).not.toBe(-122.4194155);
      
      // Should be close to original
      expect(Math.abs(approximate.latitude - 37.7749295)).toBeLessThan(0.01);
      expect(Math.abs(approximate.longitude - (-122.4194155))).toBeLessThan(0.01);
    });
  });

  describe('calculateBearing', () => {
    it('should calculate bearing correctly', () => {
      // From San Francisco to Los Angeles (roughly southeast)
      const bearing = LocationUtils.calculateBearing(
        37.7749, -122.4194, // San Francisco
        34.0522, -118.2437  // Los Angeles
      );

      // Should be roughly southeast (around 135 degrees)
      expect(bearing).toBeGreaterThan(120);
      expect(bearing).toBeLessThan(150);
    });

    it('should handle same coordinates', () => {
      const bearing = LocationUtils.calculateBearing(
        37.7749, -122.4194,
        37.7749, -122.4194
      );

      expect(bearing).toBe(0);
    });
  });

  describe('getCardinalDirection', () => {
    it('should return correct cardinal directions', () => {
      expect(LocationUtils.getCardinalDirection(0)).toBe('N');
      expect(LocationUtils.getCardinalDirection(45)).toBe('NE');
      expect(LocationUtils.getCardinalDirection(90)).toBe('E');
      expect(LocationUtils.getCardinalDirection(135)).toBe('SE');
      expect(LocationUtils.getCardinalDirection(180)).toBe('S');
      expect(LocationUtils.getCardinalDirection(225)).toBe('SW');
      expect(LocationUtils.getCardinalDirection(270)).toBe('W');
      expect(LocationUtils.getCardinalDirection(315)).toBe('NW');
    });

    it('should handle angles over 360', () => {
      expect(LocationUtils.getCardinalDirection(405)).toBe('NE'); // 405 % 360 = 45
    });
  });

  describe('calculateDestination', () => {
    it('should calculate destination point correctly', () => {
      const destination = LocationUtils.calculateDestination(
        37.7749, -122.4194, // San Francisco
        90, // East
        10 // 10 km
      );

      // Should be east of San Francisco
      expect(destination.longitude).toBeGreaterThan(-122.4194);
      expect(destination.latitude).toBeCloseTo(37.7749, 2);
    });
  });

  describe('findClosestLocation', () => {
    it('should find closest location', () => {
      const userLocation = { latitude: 37.7749, longitude: -122.4194 };
      const locations = [
        { id: 1, latitude: 37.7849, longitude: -122.4094 }, // ~1.5 km away
        { id: 2, latitude: 37.7649, longitude: -122.4294 }, // ~1.5 km away
        { id: 3, latitude: 37.7750, longitude: -122.4195 }, // ~100m away
      ];

      const closest = LocationUtils.findClosestLocation(userLocation, locations);

      expect(closest?.id).toBe(3);
    });

    it('should return null for empty array', () => {
      const userLocation = { latitude: 37.7749, longitude: -122.4194 };
      const locations: any[] = [];

      const closest = LocationUtils.findClosestLocation(userLocation, locations);

      expect(closest).toBe(null);
    });
  });

  describe('groupLocationsByProximity', () => {
    it('should group nearby locations', () => {
      const locations = [
        { id: 1, latitude: 37.7749, longitude: -122.4194 },
        { id: 2, latitude: 37.7750, longitude: -122.4195 }, // Very close to #1
        { id: 3, latitude: 37.8049, longitude: -122.4094 }, // Far from others
        { id: 4, latitude: 37.7751, longitude: -122.4196 }, // Close to #1 and #2
      ];

      const groups = LocationUtils.groupLocationsByProximity(locations, 1); // 1km radius

      expect(groups).toHaveLength(2); // Should have 2 groups
      expect(groups[0]).toHaveLength(3); // First group should have 3 locations
      expect(groups[1]).toHaveLength(1); // Second group should have 1 location
    });
  });

  describe('isValidCoordinates', () => {
    it('should validate correct coordinates', () => {
      expect(LocationUtils.isValidCoordinates(37.7749, -122.4194)).toBe(true);
      expect(LocationUtils.isValidCoordinates(0, 0)).toBe(true);
      expect(LocationUtils.isValidCoordinates(90, 180)).toBe(true);
      expect(LocationUtils.isValidCoordinates(-90, -180)).toBe(true);
    });

    it('should reject invalid coordinates', () => {
      expect(LocationUtils.isValidCoordinates(91, 0)).toBe(false); // Latitude > 90
      expect(LocationUtils.isValidCoordinates(-91, 0)).toBe(false); // Latitude < -90
      expect(LocationUtils.isValidCoordinates(0, 181)).toBe(false); // Longitude > 180
      expect(LocationUtils.isValidCoordinates(0, -181)).toBe(false); // Longitude < -180
      expect(LocationUtils.isValidCoordinates(NaN, 0)).toBe(false); // NaN latitude
      expect(LocationUtils.isValidCoordinates(0, NaN)).toBe(false); // NaN longitude
    });
  });

  describe('generateRandomLocationInRadius', () => {
    it('should generate location within specified radius', () => {
      const center = { latitude: 37.7749, longitude: -122.4194 };
      const radius = 5; // 5 km

      const randomLocation = LocationUtils.generateRandomLocationInRadius(
        center.latitude,
        center.longitude,
        radius
      );

      // Calculate distance to verify it's within radius
      const distance = Math.sqrt(
        Math.pow(randomLocation.latitude - center.latitude, 2) +
        Math.pow(randomLocation.longitude - center.longitude, 2)
      ) * 111; // Rough conversion to km

      expect(distance).toBeLessThanOrEqual(radius);
    });
  });

  describe('getAccuracyDescription', () => {
    it('should return correct accuracy descriptions', () => {
      expect(LocationUtils.getAccuracyDescription(5).level).toBe('high');
      expect(LocationUtils.getAccuracyDescription(5).description).toContain('Very accurate');

      expect(LocationUtils.getAccuracyDescription(30).level).toBe('high');
      expect(LocationUtils.getAccuracyDescription(30).description).toContain('Good');

      expect(LocationUtils.getAccuracyDescription(75).level).toBe('medium');
      expect(LocationUtils.getAccuracyDescription(75).description).toContain('Moderate');

      expect(LocationUtils.getAccuracyDescription(300).level).toBe('medium');
      expect(LocationUtils.getAccuracyDescription(300).description).toContain('Fair');

      expect(LocationUtils.getAccuracyDescription(1000).level).toBe('low');
      expect(LocationUtils.getAccuracyDescription(1000).description).toContain('Low');
    });
  });

  describe('applyPrivacySettings', () => {
    const location = { latitude: 37.7749, longitude: -122.4194 };

    it('should return exact location when exact sharing is enabled', () => {
      const settings: LocationPrivacySettings = {
        shareExactLocation: true,
        shareApproximateLocation: true,
        shareLocationInPosts: true,
        allowLocationBasedRecommendations: true,
      };

      const result = LocationUtils.applyPrivacySettings(location, settings);

      expect(result).toEqual(location);
    });

    it('should return approximate location when only approximate sharing is enabled', () => {
      const settings: LocationPrivacySettings = {
        shareExactLocation: false,
        shareApproximateLocation: true,
        shareLocationInPosts: true,
        allowLocationBasedRecommendations: true,
      };

      const result = LocationUtils.applyPrivacySettings(location, settings);

      expect(result).not.toEqual(location);
      expect(result?.latitude).toBeCloseTo(location.latitude, 1);
      expect(result?.longitude).toBeCloseTo(location.longitude, 1);
    });

    it('should return null when no location sharing is enabled', () => {
      const settings: LocationPrivacySettings = {
        shareExactLocation: false,
        shareApproximateLocation: false,
        shareLocationInPosts: true,
        allowLocationBasedRecommendations: true,
      };

      const result = LocationUtils.applyPrivacySettings(location, settings);

      expect(result).toBe(null);
    });
  });

  describe('getSearchRadiusOptions', () => {
    it('should return valid radius options', () => {
      const options = LocationUtils.getSearchRadiusOptions();

      expect(options).toHaveLength(6);
      expect(options[0]).toEqual({ value: 1, label: '1 km' });
      expect(options[5]).toEqual({ value: 50, label: '50 km' });
    });
  });

  describe('calculateCircularArea', () => {
    it('should calculate area correctly', () => {
      const area = LocationUtils.calculateCircularArea(5); // 5 km radius
      const expectedArea = Math.PI * 25; // π * r²

      expect(area).toBeCloseTo(expectedArea, 2);
    });
  });

  describe('estimateTravelTime', () => {
    it('should estimate walking time correctly', () => {
      const result = LocationUtils.estimateTravelTime(2.5, 'walking'); // 2.5 km walking
      
      expect(result.minutes).toBe(30); // 2.5 km at 5 km/h = 0.5 hours = 30 minutes
      expect(result.formatted).toBe('30 min');
    });

    it('should estimate cycling time correctly', () => {
      const result = LocationUtils.estimateTravelTime(7.5, 'cycling'); // 7.5 km cycling
      
      expect(result.minutes).toBe(30); // 7.5 km at 15 km/h = 0.5 hours = 30 minutes
      expect(result.formatted).toBe('30 min');
    });

    it('should estimate driving time correctly', () => {
      const result = LocationUtils.estimateTravelTime(40, 'driving'); // 40 km driving
      
      expect(result.minutes).toBe(60); // 40 km at 40 km/h = 1 hour = 60 minutes
      expect(result.formatted).toBe('1h');
    });

    it('should format hours and minutes correctly', () => {
      const result = LocationUtils.estimateTravelTime(50, 'driving'); // 50 km driving
      
      expect(result.minutes).toBe(75); // 50 km at 40 km/h = 1.25 hours = 75 minutes
      expect(result.formatted).toBe('1h 15m');
    });
  });
});