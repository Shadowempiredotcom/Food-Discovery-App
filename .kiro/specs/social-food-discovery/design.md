# Design Document

## Overview

The Social Food Discovery App (FoodLoop) is designed as a mobile-first social platform that combines location-based content discovery with visual food sharing. The architecture emphasizes real-time location processing, efficient media handling, and scalable social features while maintaining a clean, food-focused user experience.

The system follows a client-server architecture with a React Native mobile client, Supabase backend services, and integrated third-party services for enhanced functionality. The design prioritizes performance, user engagement, and seamless content discovery through sophisticated feed algorithms.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Mobile Client"
        A[React Native App]
        B[GPS/Location Services]
        C[Camera/Gallery]
        D[Push Notifications]
    end
    
    subgraph "Backend Services"
        E[Supabase Database]
        F[Supabase Auth]
        G[Supabase Storage]
        H[Edge Functions]
    end
    
    subgraph "External Services"
        I[Firebase FCM]
        J[Cloudinary CDN]
        K[PostHog Analytics]
        L[Maps API]
    end
    
    A --> F
    A --> E
    A --> G
    A --> H
    B --> A
    C --> A
    D --> I
    H --> I
    G --> J
    A --> K
    A --> L
```

### Technology Stack

**Frontend:**
- React Native with TypeScript for cross-platform mobile development
- React Navigation for screen management
- React Query for state management and caching
- React Native Maps for location visualization
- Expo Camera for photo capture

**Backend:**
- Supabase PostgreSQL database for data persistence
- Supabase Auth for user authentication and authorization
- Supabase Storage for media file management
- Supabase Edge Functions for serverless business logic

**External Services:**
- Firebase Cloud Messaging for push notifications
- Cloudinary for image optimization and CDN delivery
- PostHog for user analytics and behavior tracking
- Device GPS API for location services

## Components and Interfaces

### Core Components

#### 1. Authentication System
- **Purpose**: Manages user registration, login, and session management
- **Implementation**: Supabase Auth with email/password and social login options
- **Security**: JWT tokens with automatic refresh, secure session storage

#### 2. Location Service
- **Purpose**: Handles GPS tracking, location permissions, and proximity calculations
- **Implementation**: React Native Geolocation API with background location updates
- **Privacy**: User-controlled location sharing with granular permissions

#### 3. Feed Engine
- **Purpose**: Generates personalized and location-based content feeds
- **Components**:
  - Nearby Feed Generator: Filters posts by geographic proximity
  - Discovery Feed Algorithm: Ranks content by engagement and user preferences
  - Content Mixer: Balances vendor and user-generated content

#### 4. Media Management
- **Purpose**: Handles photo upload, processing, and delivery
- **Implementation**: Supabase Storage with Cloudinary integration for optimization
- **Features**: Automatic image compression, multiple resolution generation, CDN delivery

#### 5. Social Interaction Engine
- **Purpose**: Manages likes, comments, follows, and notifications
- **Implementation**: Real-time database updates with optimistic UI updates
- **Scalability**: Denormalized engagement counters for performance

### API Interfaces

#### User Management API
```typescript
interface UserProfile {
  id: string;
  email: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  user_type: 'regular' | 'vendor';
  created_at: string;
  follower_count: number;
  following_count: number;
}

interface VendorProfile extends UserProfile {
  business_name: string;
  address: string;
  coordinates: [number, number];
  contact_info: ContactInfo;
  menu_highlights: string[];
  delivery_links: DeliveryLink[];
}
```

#### Content API
```typescript
interface FoodPost {
  id: string;
  author_id: string;
  image_url: string;
  caption: string;
  location_tag?: LocationTag;
  created_at: string;
  like_count: number;
  comment_count: number;
  is_liked: boolean;
  is_saved: boolean;
}

interface LocationTag {
  latitude: number;
  longitude: number;
  address?: string;
  venue_name?: string;
}
```

#### Feed API
```typescript
interface FeedRequest {
  user_id: string;
  feed_type: 'nearby' | 'discovery';
  location?: [number, number];
  radius_km?: number;
  filter?: 'all' | 'vendors' | 'foodies' | 'trending';
  limit: number;
  offset: number;
}

interface FeedResponse {
  posts: FoodPost[];
  has_more: boolean;
  next_offset: number;
}
```

## Data Models

### Database Schema

#### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  username VARCHAR UNIQUE NOT NULL,
  display_name VARCHAR NOT NULL,
  avatar_url TEXT,
  user_type user_type_enum DEFAULT 'regular',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Vendor Profiles Table
```sql
CREATE TABLE vendor_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  business_name VARCHAR NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  contact_phone VARCHAR,
  contact_email VARCHAR,
  website_url TEXT,
  menu_highlights TEXT[],
  delivery_links JSONB
);
```

#### Posts Table
```sql
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES users(id) NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_address TEXT,
  venue_name TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_posts_location ON posts USING GIST (
  ll_to_earth(latitude, longitude)
) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
```

#### Engagement Tables
```sql
CREATE TABLE likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  post_id UUID REFERENCES posts(id) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  post_id UUID REFERENCES posts(id) NOT NULL,
  content TEXT NOT NULL CHECK (length(content) <= 150),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID REFERENCES users(id) NOT NULL,
  following_id UUID REFERENCES users(id) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(follower_id, following_id)
);

CREATE TABLE saved_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  post_id UUID REFERENCES posts(id) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);
```

### Feed Algorithm Design

#### Nearby Feed Algorithm
1. **Location Query**: Use PostGIS earth distance functions to find posts within radius
2. **Content Mixing**: Alternate between vendor and user posts (60% user, 40% vendor)
3. **Recency Weighting**: Prioritize posts from the last 24 hours
4. **Engagement Boost**: Slightly boost posts with high engagement within location

#### Discovery Feed Algorithm
```typescript
interface FeedScore {
  engagement_score: number;  // (likes + comments * 2) / hours_since_post
  recency_score: number;     // Exponential decay over 48 hours
  follow_boost: number;      // 2x multiplier for followed accounts
  diversity_score: number;   // Geographic and content diversity
  final_score: number;       // Weighted combination
}
```

## Error Handling

### Client-Side Error Handling

#### Network Errors
- **Offline Mode**: Cache recent feed content for offline viewing
- **Retry Logic**: Exponential backoff for failed requests
- **User Feedback**: Clear error messages with retry options

#### Location Errors
- **Permission Denied**: Graceful fallback to Discovery Feed
- **GPS Unavailable**: Use last known location with user notification
- **Accuracy Issues**: Validate location accuracy before using for nearby feed

#### Media Upload Errors
- **File Size Limits**: Client-side validation before upload
- **Format Validation**: Ensure supported image formats
- **Upload Failures**: Retry mechanism with progress indication

### Server-Side Error Handling

#### Database Errors
- **Connection Failures**: Connection pooling with automatic retry
- **Query Timeouts**: Optimized queries with appropriate indexes
- **Constraint Violations**: Proper error responses with user-friendly messages

#### Rate Limiting
- **API Endpoints**: Implement rate limiting per user/IP
- **Upload Limits**: Restrict file uploads per user per time period
- **Spam Prevention**: Content moderation and user reporting systems

## Testing Strategy

### Unit Testing
- **Component Testing**: React Native components with Jest and React Native Testing Library
- **Service Testing**: Business logic functions and API integrations
- **Utility Testing**: Location calculations, feed algorithms, and data transformations

### Integration Testing
- **API Testing**: End-to-end API workflows with Supabase
- **Database Testing**: Data integrity and query performance
- **External Service Testing**: Mock external APIs for consistent testing

### Performance Testing
- **Feed Performance**: Load testing for feed generation with large datasets
- **Image Upload**: Test upload performance with various file sizes
- **Location Queries**: Benchmark geographic queries with different user densities

### User Acceptance Testing
- **Core Flows**: Post creation, feed browsing, social interactions
- **Location Accuracy**: Test location-based features in various environments
- **Cross-Platform**: Ensure consistent experience across iOS and Android

### Security Testing
- **Authentication**: Test JWT token handling and session management
- **Authorization**: Verify proper access controls for user data
- **Input Validation**: Test for SQL injection and XSS vulnerabilities
- **Privacy**: Ensure location data is handled according to privacy requirements