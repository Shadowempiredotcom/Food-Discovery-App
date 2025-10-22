// User Types
export interface User {
  id: string;
  email: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  user_type: 'regular' | 'vendor';
  created_at: string;
  updated_at: string;
}

export interface UserProfile extends User {
  follower_count: number;
  following_count: number;
  posts_count: number;
}

export interface VendorProfile extends UserProfile {
  business_name: string;
  address: string;
  latitude: number;
  longitude: number;
  contact_phone?: string;
  contact_email?: string;
  website_url?: string;
  menu_highlights: string[];
  delivery_links: DeliveryLink[];
}

export interface DeliveryLink {
  platform: string;
  url: string;
  name: string;
}

// Location Types
export interface LocationTag {
  latitude: number;
  longitude: number;
  address?: string;
  venue_name?: string;
}

export interface LocationPermission {
  granted: boolean;
  accuracy?: 'high' | 'low';
  canAskAgain?: boolean;
}

// Post Types
export interface FoodPost {
  id: string;
  author_id: string;
  author: UserProfile;
  image_url: string;
  caption?: string;
  location_tag?: LocationTag;
  created_at: string;
  updated_at: string;
  like_count: number;
  comment_count: number;
  is_liked: boolean;
  is_saved: boolean;
  cloudinary_public_id?: string;
  cloudinary_url?: string;
}

export interface CreatePostData {
  image_url: string;
  caption?: string;
  location_tag?: LocationTag;
}

// Social Interaction Types
export interface Like {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  user_id: string;
  post_id: string;
  content: string;
  created_at: string;
  author: UserProfile;
}

export interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface SavedPost {
  id: string;
  user_id: string;
  post_id: string;
  post: FoodPost;
  created_at: string;
}

// Feed Types
export type FeedType = 'nearby' | 'discovery';
export type FeedFilter = 'all' | 'vendors' | 'foodies' | 'trending';

export interface FeedRequest {
  user_id: string;
  feed_type: FeedType;
  location?: [number, number];
  radius_km?: number;
  filter?: FeedFilter;
  limit: number;
  offset: number;
}

export interface FeedResponse {
  posts: FoodPost[];
  has_more: boolean;
  next_offset: number;
}

// Authentication Types
export interface AuthUser {
  id: string;
  email: string;
  user_type: 'regular' | 'vendor';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  username: string;
  display_name: string;
  user_type: 'regular' | 'vendor';
}

// Navigation Types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Onboarding: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  NearbyFeed: undefined;
  DiscoveryFeed: undefined;
  CreatePost: undefined;
  Profile: { userId?: string };
  Settings: undefined;
};

export type ProfileStackParamList = {
  ProfileView: { userId?: string };
  EditProfile: undefined;
  FollowersList: { userId: string };
  FollowingList: { userId: string };
  SavedPosts: undefined;
};

// API Response Types
export interface ApiResponse<T> {
  data: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
  };
}

// Error Types
export interface AppError {
  code: string;
  message: string;
  details?: any;
}

// Notification Types
export interface NotificationPayload {
  type: 'like' | 'comment' | 'follow' | 'new_post';
  title: string;
  body: string;
  data: {
    post_id?: string;
    user_id?: string;
    comment_id?: string;
  };
}// Media Typ
es
export interface ImagePickerResult {
  uri: string;
  type: string;
  name: string;
}

export interface ImageUploadResult {
  url: string;
  path: string;
  publicUrl: string;
}

export interface ImageCompressionOptions {
  quality: number;
  maxWidth?: number;
  maxHeight?: number;
}

export interface MediaUploadState {
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
}

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
}

export interface ImageMetadata {
  name: string;
  size: number;
  created_at: string;
  updated_at: string;
  metadata: {
    width?: number;
    height?: number;
    format?: string;
  };
}// Clou
dinary Types
export interface CloudinaryTransformOptions {
  width?: number;
  height?: number;
  crop?: 'fill' | 'fit' | 'scale' | 'crop' | 'thumb' | 'limit' | 'pad';
  quality?: number | 'auto';
  format?: 'auto' | 'webp' | 'jpg' | 'png';
  gravity?: 'auto' | 'center' | 'face' | 'faces';
  radius?: number | 'max';
  effect?: string;
  overlay?: string;
}

export interface CloudinaryUploadResult {
  public_id: string;
  version: number;
  signature: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  created_at: string;
  tags: string[];
  bytes: number;
  type: string;
  etag: string;
  placeholder: boolean;
  url: string;
  secure_url: string;
  access_mode: string;
  original_filename: string;
}

export interface ResponsiveImageUrls {
  thumbnail: string;
  small: string;
  medium: string;
  large: string;
  original: string;
}