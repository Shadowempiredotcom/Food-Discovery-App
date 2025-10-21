import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { VendorProfile, DeliveryLink } from '@/types';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';

interface VendorProfileInfoProps {
  vendorProfile: VendorProfile;
  isOwnProfile?: boolean;
  onEditPress?: () => void;
}

export default function VendorProfileInfo({ 
  vendorProfile, 
  isOwnProfile = false,
  onEditPress 
}: VendorProfileInfoProps) {

  const handlePhonePress = () => {
    if (vendorProfile.contact_phone) {
      const phoneUrl = `tel:${vendorProfile.contact_phone}`;
      Linking.openURL(phoneUrl).catch(() => {
        Alert.alert('Error', 'Unable to make phone call');
      });
    }
  };

  const handleEmailPress = () => {
    if (vendorProfile.contact_email) {
      const emailUrl = `mailto:${vendorProfile.contact_email}`;
      Linking.openURL(emailUrl).catch(() => {
        Alert.alert('Error', 'Unable to open email client');
      });
    }
  };

  const handleWebsitePress = () => {
    if (vendorProfile.website_url) {
      Linking.openURL(vendorProfile.website_url).catch(() => {
        Alert.alert('Error', 'Unable to open website');
      });
    }
  };

  const handleDeliveryLinkPress = (link: DeliveryLink) => {
    Linking.openURL(link.url).catch(() => {
      Alert.alert('Error', `Unable to open ${link.platform}`);
    });
  };

  const handleDirectionsPress = () => {
    const { latitude, longitude } = vendorProfile;
    const url = `https://maps.google.com/?q=${latitude},${longitude}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Unable to open maps');
    });
  };

  return (
    <View style={styles.container}>
      {/* Business Header */}
      <View style={styles.businessHeader}>
        <View style={styles.businessInfo}>
          <Text style={styles.businessName}>{vendorProfile.business_name}</Text>
          <Text style={styles.businessAddress}>{vendorProfile.address}</Text>
        </View>
        
        {isOwnProfile && onEditPress && (
          <TouchableOpacity onPress={onEditPress} style={styles.editButton}>
            <Ionicons name="pencil" size={16} color={COLORS.primary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Contact Information */}
      <View style={styles.contactSection}>
        <Text style={styles.sectionTitle}>Contact</Text>
        
        <View style={styles.contactGrid}>
          {vendorProfile.contact_phone && (
            <TouchableOpacity style={styles.contactItem} onPress={handlePhonePress}>
              <Ionicons name="call" size={16} color={COLORS.primary} />
              <Text style={styles.contactText}>{vendorProfile.contact_phone}</Text>
            </TouchableOpacity>
          )}
          
          {vendorProfile.contact_email && (
            <TouchableOpacity style={styles.contactItem} onPress={handleEmailPress}>
              <Ionicons name="mail" size={16} color={COLORS.primary} />
              <Text style={styles.contactText}>{vendorProfile.contact_email}</Text>
            </TouchableOpacity>
          )}
          
          {vendorProfile.website_url && (
            <TouchableOpacity style={styles.contactItem} onPress={handleWebsitePress}>
              <Ionicons name="globe" size={16} color={COLORS.primary} />
              <Text style={styles.contactText}>Website</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity style={styles.contactItem} onPress={handleDirectionsPress}>
            <Ionicons name="navigate" size={16} color={COLORS.primary} />
            <Text style={styles.contactText}>Directions</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Menu Highlights */}
      {vendorProfile.menu_highlights && vendorProfile.menu_highlights.length > 0 && (
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Menu Highlights</Text>
          <View style={styles.menuGrid}>
            {vendorProfile.menu_highlights.map((item, index) => (
              <View key={index} style={styles.menuItem}>
                <Text style={styles.menuItemText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Delivery Links */}
      {vendorProfile.delivery_links && vendorProfile.delivery_links.length > 0 && (
        <View style={styles.deliverySection}>
          <Text style={styles.sectionTitle}>Order Online</Text>
          <View style={styles.deliveryGrid}>
            {vendorProfile.delivery_links.map((link, index) => (
              <TouchableOpacity 
                key={index} 
                style={styles.deliveryItem}
                onPress={() => handleDeliveryLinkPress(link)}
              >
                <Ionicons name="restaurant" size={16} color={COLORS.primary} />
                <Text style={styles.deliveryText}>{link.name}</Text>
                <Text style={styles.deliveryPlatform}>{link.platform}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
  },
  businessHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  businessInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  businessAddress: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  editButton: {
    padding: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
  },
  contactSection: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  contactGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    minWidth: '45%',
  },
  contactText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.text,
    marginLeft: SPACING.xs,
    flex: 1,
  },
  menuSection: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  menuItem: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
    marginBottom: SPACING.xs,
  },
  menuItemText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  deliverySection: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  deliveryGrid: {
    gap: SPACING.sm,
  },
  deliveryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  deliveryText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    marginLeft: SPACING.sm,
    flex: 1,
  },
  deliveryPlatform: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    backgroundColor: COLORS.primary,
    color: COLORS.background,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
});