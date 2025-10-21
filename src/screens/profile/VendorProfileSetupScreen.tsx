import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useVendorProfile } from '@/hooks/useUserProfile';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { ProfileValidation } from '@/utils/profileValidation';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';
import { DeliveryLink } from '@/types';

export default function VendorProfileSetupScreen() {
  const navigation = useNavigation();
  const { upsertVendor, isUpdating } = useVendorProfile();

  const [formData, setFormData] = useState({
    business_name: '',
    address: '',
    latitude: 0,
    longitude: 0,
    contact_phone: '',
    contact_email: '',
    website_url: '',
    menu_highlights: [''],
    delivery_links: [] as DeliveryLink[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleMenuHighlightChange = (index: number, value: string) => {
    const newHighlights = [...formData.menu_highlights];
    newHighlights[index] = value;
    setFormData(prev => ({ ...prev, menu_highlights: newHighlights }));
  };

  const addMenuHighlight = () => {
    if (formData.menu_highlights.length < 10) {
      setFormData(prev => ({
        ...prev,
        menu_highlights: [...prev.menu_highlights, '']
      }));
    }
  };

  const removeMenuHighlight = (index: number) => {
    if (formData.menu_highlights.length > 1) {
      const newHighlights = formData.menu_highlights.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, menu_highlights: newHighlights }));
    }
  };

  const addDeliveryLink = () => {
    if (formData.delivery_links.length < 5) {
      setFormData(prev => ({
        ...prev,
        delivery_links: [...prev.delivery_links, { platform: '', url: '', name: '' }]
      }));
    }
  };

  const updateDeliveryLink = (index: number, field: keyof DeliveryLink, value: string) => {
    const newLinks = [...formData.delivery_links];
    newLinks[index] = { ...newLinks[index], [field]: value };
    setFormData(prev => ({ ...prev, delivery_links: newLinks }));
  };

  const removeDeliveryLink = (index: number) => {
    const newLinks = formData.delivery_links.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, delivery_links: newLinks }));
  };

  const validateForm = (): boolean => {
    const validation = ProfileValidation.validateVendorProfile(formData);
    
    if (!validation.isValid) {
      const newErrors: Record<string, string> = {};
      validation.errors.forEach(error => {
        // Map validation errors to form fields
        if (error.includes('Business name')) {
          newErrors.business_name = error;
        } else if (error.includes('address')) {
          newErrors.address = error;
        } else if (error.includes('phone')) {
          newErrors.contact_phone = error;
        } else if (error.includes('email')) {
          newErrors.contact_email = error;
        } else if (error.includes('website')) {
          newErrors.website_url = error;
        }
      });
      setErrors(newErrors);
      return false;
    }

    return true;
  };

  const handleLocationPicker = () => {
    // TODO: Implement location picker when location services are ready
    Alert.alert(
      'Location Picker',
      'Location picker will be available when location services are implemented.',
      [{ text: 'OK' }]
    );
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      // Filter out empty menu highlights
      const cleanedHighlights = formData.menu_highlights.filter(item => item.trim().length > 0);
      
      // Filter out incomplete delivery links
      const cleanedLinks = formData.delivery_links.filter(link => 
        link.platform.trim().length > 0 && 
        link.url.trim().length > 0 && 
        link.name.trim().length > 0
      );

      const vendorData = {
        ...formData,
        menu_highlights: cleanedHighlights,
        delivery_links: cleanedLinks,
      };

      await upsertVendor(vendorData);
      Alert.alert('Success', 'Vendor profile created successfully!');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to create vendor profile. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Setup Business Profile</Text>
          
          <TouchableOpacity 
            onPress={handleSave} 
            style={styles.headerButton}
            disabled={isUpdating}
          >
            <Text style={[styles.saveText, isUpdating && styles.saveTextDisabled]}>
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
          {/* Business Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Business Information</Text>
            
            <Input
              label="Business Name *"
              placeholder="Enter your business name"
              value={formData.business_name}
              onChangeText={(value) => handleInputChange('business_name', value)}
              error={errors.business_name}
              leftIcon="business"
              maxLength={100}
            />

            <Input
              label="Business Address *"
              placeholder="Enter your complete business address"
              value={formData.address}
              onChangeText={(value) => handleInputChange('address', value)}
              error={errors.address}
              leftIcon="location"
              maxLength={200}
              multiline
            />

            <TouchableOpacity style={styles.locationPicker} onPress={handleLocationPicker}>
              <Ionicons name="map" size={20} color={COLORS.primary} />
              <Text style={styles.locationPickerText}>Pick Location on Map</Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Contact Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Information</Text>
            
            <Input
              label="Phone Number"
              placeholder="Enter business phone number"
              value={formData.contact_phone}
              onChangeText={(value) => handleInputChange('contact_phone', value)}
              error={errors.contact_phone}
              leftIcon="call"
              keyboardType="phone-pad"
            />

            <Input
              label="Contact Email"
              placeholder="Enter business email"
              value={formData.contact_email}
              onChangeText={(value) => handleInputChange('contact_email', value)}
              error={errors.contact_email}
              leftIcon="mail"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Input
              label="Website"
              placeholder="Enter website URL"
              value={formData.website_url}
              onChangeText={(value) => handleInputChange('website_url', value)}
              error={errors.website_url}
              leftIcon="globe"
              keyboardType="url"
              autoCapitalize="none"
            />
          </View>

          {/* Menu Highlights */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Menu Highlights</Text>
              <TouchableOpacity onPress={addMenuHighlight} style={styles.addButton}>
                <Ionicons name="add" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.sectionDescription}>
              Add your most popular dishes (up to 10)
            </Text>

            {formData.menu_highlights.map((highlight, index) => (
              <View key={index} style={styles.menuHighlightItem}>
                <Input
                  placeholder={`Menu item ${index + 1}`}
                  value={highlight}
                  onChangeText={(value) => handleMenuHighlightChange(index, value)}
                  style={styles.menuHighlightInput}
                  maxLength={50}
                />
                {formData.menu_highlights.length > 1 && (
                  <TouchableOpacity 
                    onPress={() => removeMenuHighlight(index)}
                    style={styles.removeButton}
                  >
                    <Ionicons name="remove-circle" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>

          {/* Delivery Links */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Delivery Links</Text>
              <TouchableOpacity onPress={addDeliveryLink} style={styles.addButton}>
                <Ionicons name="add" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.sectionDescription}>
              Add links to delivery platforms (up to 5)
            </Text>

            {formData.delivery_links.map((link, index) => (
              <View key={index} style={styles.deliveryLinkItem}>
                <View style={styles.deliveryLinkHeader}>
                  <Text style={styles.deliveryLinkTitle}>Link {index + 1}</Text>
                  <TouchableOpacity 
                    onPress={() => removeDeliveryLink(index)}
                    style={styles.removeButton}
                  >
                    <Ionicons name="remove-circle" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
                
                <Input
                  placeholder="Platform name (e.g., Uber Eats)"
                  value={link.platform}
                  onChangeText={(value) => updateDeliveryLink(index, 'platform', value)}
                  maxLength={30}
                />
                
                <Input
                  placeholder="Display name"
                  value={link.name}
                  onChangeText={(value) => updateDeliveryLink(index, 'name', value)}
                  maxLength={50}
                />
                
                <Input
                  placeholder="URL"
                  value={link.url}
                  onChangeText={(value) => updateDeliveryLink(index, 'url', value)}
                  keyboardType="url"
                  autoCapitalize="none"
                />
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerButton: {
    minWidth: 60,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  saveText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    textAlign: 'right',
  },
  saveTextDisabled: {
    color: COLORS.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  sectionDescription: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  locationPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    marginTop: SPACING.sm,
  },
  locationPickerText: {
    flex: 1,
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.primary,
    marginLeft: SPACING.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  addButton: {
    padding: SPACING.xs,
  },
  menuHighlightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  menuHighlightInput: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  removeButton: {
    padding: SPACING.xs,
  },
  deliveryLinkItem: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  deliveryLinkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  deliveryLinkTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
  },
});