import { supabase } from './supabase';
import * as SecureStore from 'expo-secure-store';
import { 
  AuthUser, 
  LoginCredentials, 
  RegisterCredentials, 
  ApiResponse 
} from '@/types';

// Secure storage keys
const STORAGE_KEYS = {
  ACCESS_TOKEN: 'foodloop_access_token',
  REFRESH_TOKEN: 'foodloop_refresh_token',
  USER_DATA: 'foodloop_user_data',
} as const;

export class AuthService {
  /**
   * Sign in with email and password
   */
  static async signIn(credentials: LoginCredentials): Promise<ApiResponse<AuthUser>> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      if (!data.user || !data.session) {
        return {
          data: null as any,
          error: 'Authentication failed - no user data received',
        };
      }

      // Store tokens securely
      await this.storeTokens(data.session.access_token, data.session.refresh_token);

      // Get user profile data
      const userProfile = await this.getUserProfile(data.user.id);
      
      const authUser: AuthUser = {
        id: data.user.id,
        email: data.user.email!,
        user_type: userProfile?.user_type || 'regular',
      };

      // Store user data
      await SecureStore.setItemAsync(STORAGE_KEYS.USER_DATA, JSON.stringify(authUser));

      return {
        data: authUser,
        message: 'Successfully signed in',
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
      };
    }
  }

  /**
   * Sign up with email, password, and user details
   */
  static async signUp(credentials: RegisterCredentials): Promise<ApiResponse<AuthUser>> {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: credentials.email,
        password: credentials.password,
        options: {
          data: {
            username: credentials.username,
            display_name: credentials.display_name,
            user_type: credentials.user_type,
          },
        },
      });

      if (error) {
        return {
          data: null as any,
          error: error.message,
        };
      }

      if (!data.user) {
        return {
          data: null as any,
          error: 'Registration failed - no user data received',
        };
      }

      // If email confirmation is required, return success without tokens
      if (!data.session) {
        return {
          data: {
            id: data.user.id,
            email: data.user.email!,
            user_type: credentials.user_type,
          },
          message: 'Registration successful. Please check your email for confirmation.',
        };
      }

      // Store tokens securely
      await this.storeTokens(data.session.access_token, data.session.refresh_token);

      const authUser: AuthUser = {
        id: data.user.id,
        email: data.user.email!,
        user_type: credentials.user_type,
      };

      // Store user data
      await SecureStore.setItemAsync(STORAGE_KEYS.USER_DATA, JSON.stringify(authUser));

      return {
        data: authUser,
        message: 'Successfully registered and signed in',
      };
    } catch (error) {
      return {
        data: null as any,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
      };
    }
  }

  /**
   * Sign out current user
   */
  static async signOut(): Promise<ApiResponse<null>> {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        return {
          data: null,
          error: error.message,
        };
      }

      // Clear stored tokens and user data
      await this.clearStoredData();

      return {
        data: null,
        message: 'Successfully signed out',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
      };
    }
  }

  /**
   * Get current session
   */
  static async getCurrentSession() {
    try {
      const { data, error } = await supabase.auth.getSession();
      
      if (error) {
        throw error;
      }

      return data.session;
    } catch (error) {
      console.error('Error getting current session:', error);
      return null;
    }
  }

  /**
   * Get current user
   */
  static async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const session = await this.getCurrentSession();
      
      if (!session?.user) {
        return null;
      }

      // Try to get user data from secure storage first
      const storedUserData = await SecureStore.getItemAsync(STORAGE_KEYS.USER_DATA);
      if (storedUserData) {
        return JSON.parse(storedUserData);
      }

      // Fallback to fetching from database
      const userProfile = await this.getUserProfile(session.user.id);
      
      const authUser: AuthUser = {
        id: session.user.id,
        email: session.user.email!,
        user_type: userProfile?.user_type || 'regular',
      };

      // Store for future use
      await SecureStore.setItemAsync(STORAGE_KEYS.USER_DATA, JSON.stringify(authUser));

      return authUser;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  /**
   * Refresh access token
   */
  static async refreshToken(): Promise<boolean> {
    try {
      const { data, error } = await supabase.auth.refreshSession();

      if (error || !data.session) {
        return false;
      }

      // Store new tokens
      await this.storeTokens(data.session.access_token, data.session.refresh_token);
      
      return true;
    } catch (error) {
      console.error('Error refreshing token:', error);
      return false;
    }
  }

  /**
   * Reset password
   */
  static async resetPassword(email: string): Promise<ApiResponse<null>> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'foodloop://reset-password',
      });

      if (error) {
        return {
          data: null,
          error: error.message,
        };
      }

      return {
        data: null,
        message: 'Password reset email sent successfully',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
      };
    }
  }

  /**
   * Update password
   */
  static async updatePassword(newPassword: string): Promise<ApiResponse<null>> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        return {
          data: null,
          error: error.message,
        };
      }

      return {
        data: null,
        message: 'Password updated successfully',
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
      };
    }
  }

  /**
   * Check if username is available
   */
  static async isUsernameAvailable(username: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('username')
        .eq('username', username)
        .single();

      if (error && error.code === 'PGRST116') {
        // No rows returned, username is available
        return true;
      }

      // Username exists
      return false;
    } catch (error) {
      console.error('Error checking username availability:', error);
      return false;
    }
  }

  /**
   * Validate email format
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate password strength
   */
  static validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Private helper methods
   */
  private static async storeTokens(accessToken: string, refreshToken: string | null) {
    await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    if (refreshToken) {
      await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    }
  }

  private static async clearStoredData() {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.ACCESS_TOKEN);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.USER_DATA);
  }

  private static async getUserProfile(userId: string) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('user_type, username, display_name')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching user profile:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  }
}

export default AuthService;