import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCurrentLocation, useGeocoding } from '@/hooks/useLocationService';
import { LocationService } from '@/services/locationService';
import { LocationTag } from '@/types';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';

interface LocationSuggestion {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distance?: number;
}

interface LocationPickerProps {
  onLocationSelect: (location: LocationTag) => void;
  onClose: () => void;
  initialLocation?: LocationTag;
  showCurrentLocation?: boolean;
  placeholder?: string;
}

export function LocationPicker({
  onLocationSelect,
  onClose,
  initialLocation,
  showCurrentLocation = true,
  placeholder = 'Search for a location...',
}: LocationPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationTag | null>(
    initialLocation || null
  );

  const { location: currentLocation, getCurrentLocation, isLoading: locationLoading } = useCurrentLocation();
  const { getCoordinatesFromAddress, isLoading: geocodingLoading } = useGeocoding();

  useEffect(() => {
    if (searchQuery.length > 2) {
      searchLocations(searchQuery);
    } else {
      setSuggestions([]);
    }
  }, [searchQuery]);

  const searchLocations = async (query: string) => {
    setIsSearching(true);
    
    try {
      // Get coordinates for the search query
      const coordinates = await getCoordinatesFromAddress(query);
      
      if (coordinates) {
        // Get address for the coordinates to get a formatted address
        const addressResult = await LocationService.getAddressFromCoordinates(
          coordinates.latitude,
          coordinates.longitude
        );
        
        const suggestion: LocationSuggestion = {
          id: `search-${Date.now()}`,
          name: query,
          address: addressResult.data || 'Unknown address',
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        };

        // Calculate distance if current location is available
        if (currentLocation) {
          suggestion.distance = LocationService.calculateDistance(
            currentLocation.coords.latitude,
            currentLocation.coords.longitude,
            coordinates.latitude,
            coordinates.longitude
          );
        }

        setSuggestions([suggestion]);
      } else {
        setSuggestions([]);
      }
    } catch (error) {
      console.error('Error searching locations:', error);
      setSuggestions([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleCurrentLocation = async () => {
    try {
      const location = await getCurrentLocation();
      if (location) {
        const addressResult = await LocationService.getAddressFromCoordinates(
          location.coords.latitude,
          location.coords.longitude
        );

        const locationTag: LocationTag = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          address: addressResult.data || undefined,
        };

        setSelectedLocation(locationTag);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to get current location');
    }
  };

  const handleLocationSelect = (suggestion: LocationSuggestion) => {
    const locationTag: LocationTag = {
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
      address: suggestion.address,
    };

    setSelectedLocation(locationTag);
    setSearchQuery(suggestion.name);
    setSuggestions([]);
  };

  const handleConfirm = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation);
      onClose();
    }
  };

  const handleClear = () => {
    setSelectedLocation(null);
    setSearchQuery('');
    setSuggestions([]);
  };

  const renderSuggestion = ({ item }: { item: LocationSuggestion }) => (
    <TouchableOpacity
      style={styles.suggestionItem}
      onPress={() => handleLocationSelect(item)}
    >
      <View style={styles.suggestionIcon}>
        <Ionicons name="location-outline" size={20} color={COLORS.primary} />
      </View>
      <View style={styles.suggestionContent}>
        <Text style={styles.suggestionName}>{item.name}</Text>
        <Text style={styles.suggestionAddress}>{item.address}</Text>
        {item.distance !== undefined && (
          <Text style={styles.suggestionDistance}>
            {LocationService.formatDistance(item.distance)} away
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Ionicons name="close" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Select Location</Text>
        <TouchableOpacity
          style={[styles.confirmButton, !selectedLocation && styles.confirmButtonDisabled]}
          onPress={handleConfirm}
          disabled={!selectedLocation}
        >
          <Text style={[styles.confirmButtonText, !selectedLocation && styles.confirmButtonTextDisabled]}>
            Done
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={COLORS.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={placeholder}
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {showCurrentLocation && (
          <TouchableOpacity
            style={styles.currentLocationButton}
            onPress={handleCurrentLocation}
            disabled={locationLoading}
          >
            <Ionicons name="locate" size={20} color={COLORS.primary} />
            <Text style={styles.currentLocationText}>Use Current Location</Text>
            {locationLoading && (
              <ActivityIndicator size="small" color={COLORS.primary} />
            )}
          </TouchableOpacity>
        )}
      </View>

      {selectedLocation && (
        <View style={styles.selectedLocationContainer}>
          <View style={styles.selectedLocationIcon}>
            <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
          </View>
          <View style={styles.selectedLocationContent}>
            <Text style={styles.selectedLocationTitle}>Selected Location</Text>
            <Text style={styles.selectedLocationAddress}>
              {selectedLocation.address || 'Custom location'}
            </Text>
            <Text style={styles.selectedLocationCoords}>
              {selectedLocation.latitude.toFixed(4)}, {selectedLocation.longitude.toFixed(4)}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.suggestionsContainer}>
        {isSearching || geocodingLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Searching locations...</Text>
          </View>
        ) : suggestions.length > 0 ? (
          <FlatList
            data={suggestions}
            renderItem={renderSuggestion}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
          />
        ) : searchQuery.length > 2 ? (
          <View style={styles.noResultsContainer}>
            <Ionicons name="location-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.noResultsText}>No locations found</Text>
            <Text style={styles.noResultsSubtext}>
              Try searching with a different term or use your current location
            </Text>
          </View>
        ) : (
          <View style={styles.instructionsContainer}>
            <Ionicons name="search" size={48} color={COLORS.textSecondary} />
            <Text style={styles.instructionsText}>Search for a location</Text>
            <Text style={styles.instructionsSubtext}>
              Type an address, place name, or landmark to find locations
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  closeButton: {
    padding: SPACING.xs,
  },
  title: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  confirmButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
  },
  confirmButtonDisabled: {
    backgroundColor: COLORS.border,
  },
  confirmButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.background,
  },
  confirmButtonTextDisabled: {
    color: COLORS.textSecondary,
  },
  searchContainer: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  searchIcon: {
    marginRight: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    paddingVertical: SPACING.md,
  },
  clearButton: {
    padding: SPACING.xs,
  },
  currentLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  currentLocationText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.primary,
    marginLeft: SPACING.sm,
    marginRight: SPACING.sm,
  },
  selectedLocationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  selectedLocationIcon: {
    marginRight: SPACING.md,
  },
  selectedLocationContent: {
    flex: 1,
  },
  selectedLocationTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  selectedLocationAddress: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  selectedLocationCoords: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
  },
  suggestionsContainer: {
    flex: 1,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  suggestionIcon: {
    marginRight: SPACING.md,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionName: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  suggestionAddress: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  suggestionDistance: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  noResultsText: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  noResultsSubtext: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  instructionsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  instructionsText: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  instructionsSubtext: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default LocationPicker;