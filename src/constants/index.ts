// App Configuration
export const APP_CONFIG = {
  SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
  CLOUDINARY_CLOUD_NAME: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_UPLOAD_PRESET: process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
};

// Location Configuration
export const LOCATION_CONFIG = {
  DEFAULT_RADIUS_KM: 5,
  MAX_RADIUS_KM: 50,
  LOCATION_ACCURACY: 100, // meters
  BACKGROUND_LOCATION_TASK: 'background-location-task',
};

// Feed Configuration
export const FEED_CONFIG = {
  POSTS_PER_PAGE: 20,
  MAX_CAPTION_LENGTH: 280,
  MAX_COMMENT_LENGTH: 150,
  TRENDING_WINDOW_HOURS: 24,
  CACHE_DURATION_MS: 5 * 60 * 1000, // 5 minutes
};

// Media Configuration
export const MEDIA_CONFIG = {
  MAX_IMAGE_SIZE_MB: 10,
  IMAGE_QUALITY: 0.8,
  THUMBNAIL_SIZE: 300,
  SUPPORTED_FORMATS: ['jpg', 'jpeg', 'png', 'webp'],
};

// Colors
export const COLORS = {
  primary: '#FF6B35',
  secondary: '#F7931E',
  accent: '#FFD23F',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  text: '#212529',
  textSecondary: '#6C757D',
  border: '#DEE2E6',
  error: '#DC3545',
  success: '#28A745',
  warning: '#FFC107',
  info: '#17A2B8',
};

// Typography
export const TYPOGRAPHY = {
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  fontWeights: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

// Spacing
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};