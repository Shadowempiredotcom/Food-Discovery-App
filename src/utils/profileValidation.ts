import { UserProfile, VendorProfile, DeliveryLink } from '@/types';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export class ProfileValidation {
  /**
   * Validate user profile data
   */
  static validateUserProfile(profile: Partial<UserProfile>): ValidationResult {
    const errors: string[] = [];

    // Username validation
    if (profile.username !== undefined) {
      if (!profile.username || profile.username.trim().length === 0) {
        errors.push('Username is required');
      } else if (profile.username.length < 3) {
        errors.push('Username must be at least 3 characters long');
      } else if (profile.username.length > 30) {
        errors.push('Username must be less than 30 characters');
      } else if (!/^[a-zA-Z0-9_]+$/.test(profile.username)) {
        errors.push('Username can only contain letters, numbers, and underscores');
      }
    }

    // Display name validation
    if (profile.display_name !== undefined) {
      if (!profile.display_name || profile.display_name.trim().length === 0) {
        errors.push('Display name is required');
      } else if (profile.display_name.length < 2) {
        errors.push('Display name must be at least 2 characters long');
      } else if (profile.display_name.length > 50) {
        errors.push('Display name must be less than 50 characters');
      }
    }

    // Email validation (if provided)
    if (profile.email !== undefined) {
      if (!profile.email || profile.email.trim().length === 0) {
        errors.push('Email is required');
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
        errors.push('Please enter a valid email address');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate vendor profile data
   */
  static validateVendorProfile(vendorData: Partial<VendorProfile>): ValidationResult {
    const errors: string[] = [];

    // Business name validation
    if (vendorData.business_name !== undefined) {
      if (!vendorData.business_name || vendorData.business_name.trim().length === 0) {
        errors.push('Business name is required');
      } else if (vendorData.business_name.length < 2) {
        errors.push('Business name must be at least 2 characters long');
      } else if (vendorData.business_name.length > 100) {
        errors.push('Business name must be less than 100 characters');
      }
    }

    // Address validation
    if (vendorData.address !== undefined) {
      if (!vendorData.address || vendorData.address.trim().length === 0) {
        errors.push('Business address is required');
      } else if (vendorData.address.length < 10) {
        errors.push('Please enter a complete address');
      } else if (vendorData.address.length > 200) {
        errors.push('Address must be less than 200 characters');
      }
    }

    // Coordinates validation
    if (vendorData.latitude !== undefined) {
      if (typeof vendorData.latitude !== 'number' || 
          vendorData.latitude < -90 || vendorData.latitude > 90) {
        errors.push('Invalid latitude coordinate');
      }
    }

    if (vendorData.longitude !== undefined) {
      if (typeof vendorData.longitude !== 'number' || 
          vendorData.longitude < -180 || vendorData.longitude > 180) {
        errors.push('Invalid longitude coordinate');
      }
    }

    // Contact phone validation (optional)
    if (vendorData.contact_phone && vendorData.contact_phone.trim().length > 0) {
      const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
      if (!phoneRegex.test(vendorData.contact_phone.replace(/[\s\-\(\)]/g, ''))) {
        errors.push('Please enter a valid phone number');
      }
    }

    // Contact email validation (optional)
    if (vendorData.contact_email && vendorData.contact_email.trim().length > 0) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vendorData.contact_email)) {
        errors.push('Please enter a valid contact email address');
      }
    }

    // Website URL validation (optional)
    if (vendorData.website_url && vendorData.website_url.trim().length > 0) {
      try {
        new URL(vendorData.website_url);
      } catch {
        errors.push('Please enter a valid website URL');
      }
    }

    // Menu highlights validation (optional)
    if (vendorData.menu_highlights) {
      if (vendorData.menu_highlights.length > 10) {
        errors.push('Maximum 10 menu highlights allowed');
      }
      
      vendorData.menu_highlights.forEach((item, index) => {
        if (!item || item.trim().length === 0) {
          errors.push(`Menu highlight ${index + 1} cannot be empty`);
        } else if (item.length > 50) {
          errors.push(`Menu highlight ${index + 1} must be less than 50 characters`);
        }
      });
    }

    // Delivery links validation (optional)
    if (vendorData.delivery_links) {
      if (vendorData.delivery_links.length > 5) {
        errors.push('Maximum 5 delivery links allowed');
      }

      vendorData.delivery_links.forEach((link, index) => {
        const linkErrors = this.validateDeliveryLink(link);
        if (!linkErrors.isValid) {
          linkErrors.errors.forEach(error => {
            errors.push(`Delivery link ${index + 1}: ${error}`);
          });
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate delivery link
   */
  static validateDeliveryLink(link: DeliveryLink): ValidationResult {
    const errors: string[] = [];

    // Platform validation
    if (!link.platform || link.platform.trim().length === 0) {
      errors.push('Platform name is required');
    } else if (link.platform.length > 30) {
      errors.push('Platform name must be less than 30 characters');
    }

    // URL validation
    if (!link.url || link.url.trim().length === 0) {
      errors.push('URL is required');
    } else {
      try {
        new URL(link.url);
      } catch {
        errors.push('Please enter a valid URL');
      }
    }

    // Name validation
    if (!link.name || link.name.trim().length === 0) {
      errors.push('Display name is required');
    } else if (link.name.length > 50) {
      errors.push('Display name must be less than 50 characters');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate username format and availability
   */
  static validateUsername(username: string): ValidationResult {
    const errors: string[] = [];

    if (!username || username.trim().length === 0) {
      errors.push('Username is required');
    } else {
      // Length validation
      if (username.length < 3) {
        errors.push('Username must be at least 3 characters long');
      }
      
      if (username.length > 30) {
        errors.push('Username must be less than 30 characters');
      }

      // Format validation
      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        errors.push('Username can only contain letters, numbers, and underscores');
      }

      // Reserved usernames
      const reservedUsernames = [
        'admin', 'administrator', 'root', 'system', 'support',
        'help', 'api', 'www', 'mail', 'email', 'test', 'demo',
        'foodloop', 'app', 'mobile', 'web', 'null', 'undefined'
      ];

      if (reservedUsernames.includes(username.toLowerCase())) {
        errors.push('This username is reserved and cannot be used');
      }

      // Profanity check (basic)
      const profanityWords = ['spam', 'fake', 'bot', 'scam'];
      if (profanityWords.some(word => username.toLowerCase().includes(word))) {
        errors.push('Username contains inappropriate content');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate display name
   */
  static validateDisplayName(displayName: string): ValidationResult {
    const errors: string[] = [];

    if (!displayName || displayName.trim().length === 0) {
      errors.push('Display name is required');
    } else {
      // Length validation
      if (displayName.length < 2) {
        errors.push('Display name must be at least 2 characters long');
      }
      
      if (displayName.length > 50) {
        errors.push('Display name must be less than 50 characters');
      }

      // Content validation
      if (displayName.trim() !== displayName) {
        errors.push('Display name cannot start or end with spaces');
      }

      // Check for excessive special characters
      const specialCharCount = (displayName.match(/[^a-zA-Z0-9\s]/g) || []).length;
      if (specialCharCount > displayName.length * 0.3) {
        errors.push('Display name contains too many special characters');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Sanitize text input
   */
  static sanitizeText(text: string): string {
    return text
      .trim()
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/[<>]/g, ''); // Remove potential HTML characters
  }

  /**
   * Format phone number for display
   */
  static formatPhoneNumber(phone: string): string {
    // Remove all non-digit characters except +
    const cleaned = phone.replace(/[^\d+]/g, '');
    
    // Basic formatting for US numbers
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
    }
    
    return cleaned;
  }
}

export default ProfileValidation;