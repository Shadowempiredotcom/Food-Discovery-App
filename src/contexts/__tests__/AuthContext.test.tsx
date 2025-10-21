import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../AuthContext';
import { AuthService } from '@/services/authService';
import { supabase } from '@/services/supabase';

// Mock dependencies
jest.mock('@/services/authService');
jest.mock('@/services/supabase');

const mockAuthService = AuthService as jest.Mocked<typeof AuthService>;
const mockSupabase = supabase as jest.Mocked<typeof supabase>;

// Mock auth state change listener
const mockUnsubscribe = jest.fn();
const mockOnAuthStateChange = jest.fn(() => ({
  data: { subscription: { unsubscribe: mockUnsubscribe } },
}));

mockSupabase.auth.onAuthStateChange = mockOnAuthStateChange;

describe('AuthContext', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthService.getCurrentUser.mockResolvedValue(null);
  });

  describe('initialization', () => {
    it('should initialize with loading state', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.user).toBeNull();
    });

    it('should load existing user on initialization', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        user_type: 'regular' as const,
      };

      mockAuthService.getCurrentUser.mockResolvedValue(mockUser);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('signIn', () => {
    it('should successfully sign in user', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        user_type: 'regular' as const,
      };

      mockAuthService.signIn.mockResolvedValue({
        data: mockUser,
        message: 'Successfully signed in',
      });

      let signInResult;
      await act(async () => {
        signInResult = await result.current.signIn({
          email: 'test@example.com',
          password: 'password123',
        });
      });

      expect(signInResult).toEqual({ success: true });
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isLoading).toBe(false);
    });

    it('should handle sign in errors', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      mockAuthService.signIn.mockResolvedValue({
        data: null as any,
        error: 'Invalid credentials',
      });

      let signInResult;
      await act(async () => {
        signInResult = await result.current.signIn({
          email: 'test@example.com',
          password: 'wrongpassword',
        });
      });

      expect(signInResult).toEqual({
        success: false,
        error: 'Invalid credentials',
      });
      expect(result.current.user).toBeNull();
    });

    it('should handle sign in exceptions', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      mockAuthService.signIn.mockRejectedValue(new Error('Network error'));

      let signInResult;
      await act(async () => {
        signInResult = await result.current.signIn({
          email: 'test@example.com',
          password: 'password123',
        });
      });

      expect(signInResult).toEqual({
        success: false,
        error: 'Network error',
      });
    });
  });

  describe('signUp', () => {
    it('should successfully register user', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      const mockUser = {
        id: 'user-123',
        email: 'newuser@example.com',
        user_type: 'regular' as const,
      };

      mockAuthService.signUp.mockResolvedValue({
        data: mockUser,
        message: 'Successfully registered',
      });

      let signUpResult;
      await act(async () => {
        signUpResult = await result.current.signUp({
          email: 'newuser@example.com',
          password: 'password123',
          username: 'newuser',
          display_name: 'New User',
          user_type: 'regular',
        });
      });

      expect(signUpResult).toEqual({
        success: true,
        message: 'Successfully registered',
      });
      expect(result.current.user).toEqual(mockUser);
    });

    it('should handle sign up errors', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      mockAuthService.signUp.mockResolvedValue({
        data: null as any,
        error: 'Email already exists',
      });

      let signUpResult;
      await act(async () => {
        signUpResult = await result.current.signUp({
          email: 'existing@example.com',
          password: 'password123',
          username: 'existing',
          display_name: 'Existing User',
          user_type: 'regular',
        });
      });

      expect(signUpResult).toEqual({
        success: false,
        error: 'Email already exists',
      });
      expect(result.current.user).toBeNull();
    });
  });

  describe('signOut', () => {
    it('should successfully sign out user', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      // First sign in a user
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        user_type: 'regular' as const,
      };

      mockAuthService.signIn.mockResolvedValue({
        data: mockUser,
        message: 'Successfully signed in',
      });

      // Sign in first
      await act(async () => {
        await result.current.signIn({
          email: 'test@example.com',
          password: 'password123',
        });
      });

      expect(result.current.user).toEqual(mockUser);

      // Now sign out
      mockAuthService.signOut.mockResolvedValue({
        data: null,
        message: 'Successfully signed out',
      });

      let signOutResult;
      await act(async () => {
        signOutResult = await result.current.signOut();
      });

      expect(signOutResult).toEqual({ success: true });
      expect(result.current.user).toBeNull();
    });

    it('should handle sign out errors', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      mockAuthService.signOut.mockResolvedValue({
        data: null,
        error: 'Sign out failed',
      });

      let signOutResult;
      await act(async () => {
        signOutResult = await result.current.signOut();
      });

      expect(signOutResult).toEqual({
        success: false,
        error: 'Sign out failed',
      });
    });
  });

  describe('refreshToken', () => {
    it('should successfully refresh token', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      mockAuthService.refreshToken.mockResolvedValue(true);

      let refreshResult;
      await act(async () => {
        refreshResult = await result.current.refreshToken();
      });

      expect(refreshResult).toBe(true);
    });

    it('should handle refresh token failure', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      mockAuthService.refreshToken.mockResolvedValue(false);

      let refreshResult;
      await act(async () => {
        refreshResult = await result.current.refreshToken();
      });

      expect(refreshResult).toBe(false);
    });

    it('should handle refresh token exceptions', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      mockAuthService.refreshToken.mockRejectedValue(new Error('Network error'));

      let refreshResult;
      await act(async () => {
        refreshResult = await result.current.refreshToken();
      });

      expect(refreshResult).toBe(false);
    });
  });

  describe('auth state changes', () => {
    it('should handle SIGNED_IN event', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        user_type: 'regular' as const,
      };

      mockAuthService.getCurrentUser.mockResolvedValue(mockUser);

      // Simulate auth state change
      const authStateChangeCallback = mockOnAuthStateChange.mock.calls[0][0];

      await act(async () => {
        await authStateChangeCallback('SIGNED_IN', {
          user: { id: 'user-123', email: 'test@example.com' },
        } as any);
      });

      expect(result.current.user).toEqual(mockUser);
    });

    it('should handle SIGNED_OUT event', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      // Simulate auth state change
      const authStateChangeCallback = mockOnAuthStateChange.mock.calls[0][0];

      await act(async () => {
        await authStateChangeCallback('SIGNED_OUT', null);
      });

      expect(result.current.user).toBeNull();
    });
  });

  it('should throw error when used outside provider', () => {
    // Suppress console.error for this test
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within an AuthProvider');

    consoleSpy.mockRestore();
  });
});