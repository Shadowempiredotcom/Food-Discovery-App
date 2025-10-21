import * as SecureStore from 'expo-secure-store';
import { AuthService } from '@/services/authService';

// Token storage keys
const TOKEN_KEYS = {
  ACCESS_TOKEN: 'foodloop_access_token',
  REFRESH_TOKEN: 'foodloop_refresh_token',
  TOKEN_EXPIRY: 'foodloop_token_expiry',
} as const;

export class TokenManager {
  /**
   * Store access and refresh tokens securely
   */
  static async storeTokens(accessToken: string, refreshToken: string, expiresIn?: number) {
    try {
      await SecureStore.setItemAsync(TOKEN_KEYS.ACCESS_TOKEN, accessToken);
      await SecureStore.setItemAsync(TOKEN_KEYS.REFRESH_TOKEN, refreshToken);
      
      if (expiresIn) {
        const expiryTime = Date.now() + (expiresIn * 1000);
        await SecureStore.setItemAsync(TOKEN_KEYS.TOKEN_EXPIRY, expiryTime.toString());
      }
    } catch (error) {
      console.error('Error storing tokens:', error);
      throw new Error('Failed to store authentication tokens');
    }
  }

  /**
   * Get stored access token
   */
  static async getAccessToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(TOKEN_KEYS.ACCESS_TOKEN);
    } catch (error) {
      console.error('Error retrieving access token:', error);
      return null;
    }
  }

  /**
   * Get stored refresh token
   */
  static async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(TOKEN_KEYS.REFRESH_TOKEN);
    } catch (error) {
      console.error('Error retrieving refresh token:', error);
      return null;
    }
  }

  /**
   * Check if access token is expired
   */
  static async isTokenExpired(): Promise<boolean> {
    try {
      const expiryTimeStr = await SecureStore.getItemAsync(TOKEN_KEYS.TOKEN_EXPIRY);
      
      if (!expiryTimeStr) {
        return false; // If no expiry time stored, assume token is valid
      }

      const expiryTime = parseInt(expiryTimeStr, 10);
      const currentTime = Date.now();
      
      // Add 5 minute buffer before expiry
      return currentTime >= (expiryTime - 300000);
    } catch (error) {
      console.error('Error checking token expiry:', error);
      return true; // Assume expired on error
    }
  }

  /**
   * Refresh access token if needed
   */
  static async ensureValidToken(): Promise<string | null> {
    try {
      const isExpired = await this.isTokenExpired();
      
      if (isExpired) {
        const refreshSuccess = await AuthService.refreshToken();
        
        if (!refreshSuccess) {
          await this.clearTokens();
          return null;
        }
      }

      return await this.getAccessToken();
    } catch (error) {
      console.error('Error ensuring valid token:', error);
      return null;
    }
  }

  /**
   * Clear all stored tokens
   */
  static async clearTokens() {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEYS.ACCESS_TOKEN);
      await SecureStore.deleteItemAsync(TOKEN_KEYS.REFRESH_TOKEN);
      await SecureStore.deleteItemAsync(TOKEN_KEYS.TOKEN_EXPIRY);
    } catch (error) {
      console.error('Error clearing tokens:', error);
    }
  }

  /**
   * Check if user has valid authentication
   */
  static async hasValidAuthentication(): Promise<boolean> {
    try {
      const accessToken = await this.getAccessToken();
      const refreshToken = await this.getRefreshToken();
      
      if (!accessToken || !refreshToken) {
        return false;
      }

      // Try to ensure we have a valid token
      const validToken = await this.ensureValidToken();
      return validToken !== null;
    } catch (error) {
      console.error('Error checking authentication validity:', error);
      return false;
    }
  }
}

export default TokenManager;