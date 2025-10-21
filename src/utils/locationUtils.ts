import { LocationService } from '@/services/locationService';
import { LOCATION_CONFIG } from '@/constants';

/**
 * Location-based utility functions for the app
 */

export interface LocationBounds {
  northEast: { latitude: number; longitude: number };
  southWest: { latitude: number; longitude: number };
}

export interface LocationPrivacySettings {
  shareExactLocation: boolean;
  shareApproximateLocation: boolean;
  shareLocationInPosts: boolean;
  allowLocationBasedRecommendations: boolean;
}

export class LocationUtils {
  /**
   * Calculate bounding box for a given center point and radius
   */
  static getBoundingBox(
    centerLat: number,
    centerLon: number,
    radiusKm: number
  ): LocationBounds {
    // Earth's radius in kilometers
    const earthRadius = 6371;
    
    // Convert radius to radians
    const radiusRad = radiusKm / earthRadius;
    
    // Calculate latitude bounds
    const latDelta = radiusRad * (180 / Math.PI);
    const minLat = centerLat - latDelta;
    const maxLat = centerLat + latDelta;
    
    // Calculate longitude bounds (accounting for latitude)
    const lonDelta = radiusRad * (180 / Math.PI) / Math.cos(centerLat * Math.PI / 180);
    const minLon = centerLon - lonDelta;
    const maxLon = centerLon + lonDelta;
    
    return {
      northEast: { latitude: maxLat, longitude: maxLon },
      southWest: { latitude: minLat, longitude: minLon },
    };
  }

  /**
   * Check if a point is within bounding box
   */
  static isWithinBounds(
    point: { latitude: number; longitude: number },
    bounds: LocationBounds
  ): boolean {
    return (
      point.latitude >= bounds.southWest.latitude &&
      point.latitude <= bounds.northEast.latitude &&
      point.longitude >= bounds.southWest.longitude &&
      point.longitude <= bounds.northEast.longitude
    );
  }

  /**
   * Get the center point of a bounding box
   */
  static getBoundsCenter(bounds: LocationBounds): { latitude: number; longitude: number } {
    return {
      latitude: (bounds.northEast.latitude + bounds.southWest.latitude) / 2,
      longitude: (bounds.northEast.longitude + bounds.southWest.longitude) / 2,
    };
  }

  /**
   * Format coordinates for display
   */
  static formatCoordinates(
    latitude: number,
    longitude: number,
    precision: number = 4
  ): string {
    const lat = latitude.toFixed(precision);
    const lon = longitude.toFixed(precision);
    const latDir = latitude >= 0 ? 'N' : 'S';
    const lonDir = longitude >= 0 ? 'E' : 'W';
    
    return `${Math.abs(parseFloat(lat))}°${latDir}, ${Math.abs(parseFloat(lon))}°${lonDir}`;
  }

  /**
   * Get approximate location (reduced precision for privacy)
   */
  static getApproximateLocation(
    latitude: number,
    longitude: number,
    precisionKm: number = 1
  ): { latitude: number; longitude: number } {
    // Convert precision to degrees (rough approximation)
    const precisionDegrees = precisionKm / 111; // 1 degree ≈ 111 km
    
    return {
      latitude: Math.round(latitude / precisionDegrees) * precisionDegrees,
      longitude: Math.round(longitude / precisionDegrees) * precisionDegrees,
    };
  }

  /**
   * Calculate bearing between two points
   */
  static calculateBearing(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    
    const y = Math.sin(dLon) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - 
              Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
    
    const bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360; // Normalize to 0-360
  }

  /**
   * Get cardinal direction from bearing
   */
  static getCardinalDirection(bearing: number): string {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(bearing / 45) % 8;
    return directions[index];
  }

  /**
   * Calculate destination point given start point, bearing, and distance
   */
  static calculateDestination(
    startLat: number,
    startLon: number,
    bearing: number,
    distanceKm: number
  ): { latitude: number; longitude: number } {
    const earthRadius = 6371; // km
    const bearingRad = bearing * Math.PI / 180;
    const startLatRad = startLat * Math.PI / 180;
    const startLonRad = startLon * Math.PI / 180;
    
    const destLatRad = Math.asin(
      Math.sin(startLatRad) * Math.cos(distanceKm / earthRadius) +
      Math.cos(startLatRad) * Math.sin(distanceKm / earthRadius) * Math.cos(bearingRad)
    );
    
    const destLonRad = startLonRad + Math.atan2(
      Math.sin(bearingRad) * Math.sin(distanceKm / earthRadius) * Math.cos(startLatRad),
      Math.cos(distanceKm / earthRadius) - Math.sin(startLatRad) * Math.sin(destLatRad)
    );
    
    return {
      latitude: destLatRad * 180 / Math.PI,
      longitude: destLonRad * 180 / Math.PI,
    };
  }

  /**
   * Find the closest point from a list of locations
   */
  static findClosestLocation<T extends { latitude: number; longitude: number }>(
    userLocation: { latitude: number; longitude: number },
    locations: T[]
  ): T | null {
    if (locations.length === 0) return null;
    
    let closest = locations[0];
    let minDistance = LocationService.calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      closest.latitude,
      closest.longitude
    );
    
    for (let i = 1; i < locations.length; i++) {
      const distance = LocationService.calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        locations[i].latitude,
        locations[i].longitude
      );
      
      if (distance < minDistance) {
        minDistance = distance;
        closest = locations[i];
      }
    }
    
    return closest;
  }

  /**
   * Group locations by proximity
   */
  static groupLocationsByProximity<T extends { latitude: number; longitude: number }>(
    locations: T[],
    radiusKm: number = 1
  ): T[][] {
    const groups: T[][] = [];
    const processed = new Set<number>();
    
    for (let i = 0; i < locations.length; i++) {
      if (processed.has(i)) continue;
      
      const group = [locations[i]];
      processed.add(i);
      
      for (let j = i + 1; j < locations.length; j++) {
        if (processed.has(j)) continue;
        
        const distance = LocationService.calculateDistance(
          locations[i].latitude,
          locations[i].longitude,
          locations[j].latitude,
          locations[j].longitude
        );
        
        if (distance <= radiusKm) {
          group.push(locations[j]);
          processed.add(j);
        }
      }
      
      groups.push(group);
    }
    
    return groups;
  }

  /**
   * Validate location coordinates
   */
  static isValidCoordinates(latitude: number, longitude: number): boolean {
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      !isNaN(latitude) &&
      !isNaN(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  }

  /**
   * Generate random location within radius (for testing)
   */
  static generateRandomLocationInRadius(
    centerLat: number,
    centerLon: number,
    radiusKm: number
  ): { latitude: number; longitude: number } {
    const randomDistance = Math.random() * radiusKm;
    const randomBearing = Math.random() * 360;
    
    return this.calculateDestination(centerLat, centerLon, randomBearing, randomDistance);
  }

  /**
   * Check if location services are available and enabled
   */
  static async checkLocationAvailability(): Promise<{
    available: boolean;
    enabled: boolean;
    message: string;
  }> {
    try {
      const enabled = await LocationService.isLocationEnabled();
      
      return {
        available: true,
        enabled,
        message: enabled 
          ? 'Location services are available and enabled'
          : 'Location services are available but disabled',
      };
    } catch (error) {
      return {
        available: false,
        enabled: false,
        message: 'Location services are not available on this device',
      };
    }
  }

  /**
   * Get location accuracy description
   */
  static getAccuracyDescription(accuracyMeters: number): {
    level: 'high' | 'medium' | 'low';
    description: string;
  } {
    if (accuracyMeters <= 10) {
      return {
        level: 'high',
        description: 'Very accurate location (within 10 meters)',
      };
    } else if (accuracyMeters <= 50) {
      return {
        level: 'high',
        description: 'Good location accuracy (within 50 meters)',
      };
    } else if (accuracyMeters <= 100) {
      return {
        level: 'medium',
        description: 'Moderate location accuracy (within 100 meters)',
      };
    } else if (accuracyMeters <= 500) {
      return {
        level: 'medium',
        description: 'Fair location accuracy (within 500 meters)',
      };
    } else {
      return {
        level: 'low',
        description: 'Low location accuracy (over 500 meters)',
      };
    }
  }

  /**
   * Apply location privacy settings
   */
  static applyPrivacySettings(
    location: { latitude: number; longitude: number },
    settings: LocationPrivacySettings
  ): { latitude: number; longitude: number } | null {
    if (!settings.shareExactLocation && !settings.shareApproximateLocation) {
      return null; // Don't share location at all
    }
    
    if (settings.shareExactLocation) {
      return location; // Share exact location
    }
    
    if (settings.shareApproximateLocation) {
      return this.getApproximateLocation(location.latitude, location.longitude, 2); // 2km precision
    }
    
    return null;
  }

  /**
   * Get location-based search radius options
   */
  static getSearchRadiusOptions(): Array<{ value: number; label: string }> {
    return [
      { value: 1, label: '1 km' },
      { value: 2, label: '2 km' },
      { value: 5, label: '5 km' },
      { value: 10, label: '10 km' },
      { value: 25, label: '25 km' },
      { value: 50, label: '50 km' },
    ];
  }

  /**
   * Calculate area of a circular region
   */
  static calculateCircularArea(radiusKm: number): number {
    return Math.PI * Math.pow(radiusKm, 2);
  }

  /**
   * Estimate travel time between two points (rough approximation)
   */
  static estimateTravelTime(
    distanceKm: number,
    mode: 'walking' | 'cycling' | 'driving' = 'walking'
  ): { minutes: number; formatted: string } {
    const speeds = {
      walking: 5, // km/h
      cycling: 15, // km/h
      driving: 40, // km/h (city driving)
    };
    
    const hours = distanceKm / speeds[mode];
    const minutes = Math.round(hours * 60);
    
    let formatted: string;
    if (minutes < 60) {
      formatted = `${minutes} min`;
    } else {
      const hrs = Math.floor(minutes / 60);
      const mins = minutes % 60;
      formatted = mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
    }
    
    return { minutes, formatted };
  }
}

export default LocationUtils;