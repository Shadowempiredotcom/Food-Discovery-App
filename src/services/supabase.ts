import { createClient } from '@supabase/supabase-js';
import { APP_CONFIG } from '@/constants';

// Initialize Supabase client
export const supabase = createClient(
  APP_CONFIG.SUPABASE_URL,
  APP_CONFIG.SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

// Database type definitions for Supabase
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          user_type: 'regular' | 'vendor';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          username: string;
          display_name: string;
          avatar_url?: string | null;
          user_type?: 'regular' | 'vendor';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          username?: string;
          display_name?: string;
          avatar_url?: string | null;
          user_type?: 'regular' | 'vendor';
          updated_at?: string;
        };
      };
      vendor_profiles: {
        Row: {
          user_id: string;
          business_name: string;
          address: string;
          latitude: number;
          longitude: number;
          contact_phone: string | null;
          contact_email: string | null;
          website_url: string | null;
          menu_highlights: string[];
          delivery_links: any;
        };
        Insert: {
          user_id: string;
          business_name: string;
          address: string;
          latitude: number;
          longitude: number;
          contact_phone?: string | null;
          contact_email?: string | null;
          website_url?: string | null;
          menu_highlights?: string[];
          delivery_links?: any;
        };
        Update: {
          business_name?: string;
          address?: string;
          latitude?: number;
          longitude?: number;
          contact_phone?: string | null;
          contact_email?: string | null;
          website_url?: string | null;
          menu_highlights?: string[];
          delivery_links?: any;
        };
      };
      posts: {
        Row: {
          id: string;
          author_id: string;
          image_url: string;
          caption: string | null;
          latitude: number | null;
          longitude: number | null;
          location_address: string | null;
          venue_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          image_url: string;
          caption?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          location_address?: string | null;
          venue_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          caption?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          location_address?: string | null;
          venue_name?: string | null;
          updated_at?: string;
        };
      };
      likes: {
        Row: {
          id: string;
          user_id: string;
          post_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          post_id: string;
          created_at?: string;
        };
        Update: never;
      };
      comments: {
        Row: {
          id: string;
          user_id: string;
          post_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          post_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          content?: string;
        };
      };
      follows: {
        Row: {
          id: string;
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          follower_id: string;
          following_id: string;
          created_at?: string;
        };
        Update: never;
      };
      saved_posts: {
        Row: {
          id: string;
          user_id: string;
          post_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          post_id: string;
          created_at?: string;
        };
        Update: never;
      };
    };
  };
}