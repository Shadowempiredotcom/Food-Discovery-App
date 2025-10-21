import { AuthService } from '../authService';
import { supabase } from '../supabase';
import * as SecureStore from 'expo-secure-store';

// Mock dependencies
jest.mock('../supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      getSession: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      updateUser: jest.fn(),
      onAuthStateChange: jest.fn(),
      refreshSession: jest.fn(),
    },
    from: jest.fn(),
  },
}));

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const mockSupabase = supabase as any;
const mockSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('signIn', () => {
    it('should successfully sign in with valid credentials', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
      };
      const mockSession = {
        access_token: 'access-token',
        refresh_token: 'refresh-token',
      };

      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null,
      });

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { user_type: 'regular' },
              error: null,
            }),
          }),
        }),
      });

      const result = await AuthService.signIn({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.data).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        user_type: 'regular',
      });
      expect(result.error).toBeUndefined();
      expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
        'foodloop_access_token',
        'access-token'
      );
    });

    it('should return error for invalid credentials', async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials' },
      });

      const result = await AuthService.signIn({
        email: 'test@example.com',
        password: 'wrongpassword',
      });

      expect(result.error).toBe('Invalid login credentials');
      expect(result.data).toBeNull();
    });

    it('should handle network errors', async () => {
      mockSupabase.auth.signInWithPassword.mockRejectedValue(
        new Error('Network error')
      );

      const result = await AuthService.signIn({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.error).toBe('Network error');
      expect(result.data).toBeNull();
    });
  });

  describe('signUp', () => {
    it('should successfully register a new user', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'newuser@example.com',
      };
      const mockSession = {
        access_token: 'access-token',
        refresh_token: 'refresh-token',
      };

      mockSupabase.auth.signUp.mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null,
      });

      const result = await AuthService.signUp({
        email: 'newuser@example.com',
        password: 'password123',
        username: 'newuser',
        display_name: 'New User',
        user_type: 'regular',
      });

      expect(result.data).toEqual({
        id: 'user-123',
        email: 'newuser@example.com',
        user_type: 'regular',
      });
      expect(result.error).toBeUndefined();
    });

    it('should handle email confirmation required', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'newuser@example.com',
      };

      mockSupabase.auth.signUp.mockResolvedValue({
        data: { user: mockUser, session: null },
        error: null,
      });

      const result = await AuthService.signUp({
        email: 'newuser@example.com',
        password: 'password123',
        username: 'newuser',
        display_name: 'New User',
        user_type: 'regular',
      });

      expect(result.message).toBe(
        'Registration successful. Please check your email for confirmation.'
      );
    });

    it('should return error for existing email', async () => {
      mockSupabase.auth.signUp.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'User already registered' },
      });

      const result = await AuthService.signUp({
        email: 'existing@example.com',
        password: 'password123',
        username: 'existing',
        display_name: 'Existing User',
        user_type: 'regular',
      });

      expect(result.error).toBe('User already registered');
      expect(result.data).toBeNull();
    });
  });

  describe('signOut', () => {
    it('should successfully sign out', async () => {
      mockSupabase.auth.signOut.mockResolvedValue({
        error: null,
      });

      const result = await AuthService.signOut();

      expect(result.error).toBeUndefined();
      expect(result.message).toBe('Successfully signed out');
      expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledTimes(3);
    });

    it('should handle sign out errors', async () => {
      mockSupabase.auth.signOut.mockResolvedValue({
        error: { message: 'Sign out failed' },
      });

      const result = await AuthService.signOut();

      expect(result.error).toBe('Sign out failed');
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user from session', async () => {
      const mockSession = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
        },
      };

      mockSupabase.auth.getSession.mockResolvedValue({
        data: { session: mockSession },
        error: null,
      });

      mockSecureStore.getItemAsync.mockResolvedValue(
        JSON.stringify({
          id: 'user-123',
          email: 'test@example.com',
          user_type: 'regular',
        })
      );

      const result = await AuthService.getCurrentUser();

      expect(result).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        user_type: 'regular',
      });
    });

    it('should return null when no session exists', async () => {
      mockSupabase.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null,
      });

      const result = await AuthService.getCurrentUser();

      expect(result).toBeNull();
    });
  });

  describe('resetPassword', () => {
    it('should successfully send reset password email', async () => {
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
        error: null,
      });

      const result = await AuthService.resetPassword('test@example.com');

      expect(result.error).toBeUndefined();
      expect(result.message).toBe('Password reset email sent successfully');
    });

    it('should handle reset password errors', async () => {
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
        error: { message: 'Email not found' },
      });

      const result = await AuthService.resetPassword('nonexistent@example.com');

      expect(result.error).toBe('Email not found');
    });
  });

  describe('isUsernameAvailable', () => {
    it('should return true for available username', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' },
            }),
          }),
        }),
      });

      const result = await AuthService.isUsernameAvailable('newusername');

      expect(result).toBe(true);
    });

    it('should return false for taken username', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { username: 'takenusername' },
              error: null,
            }),
          }),
        }),
      });

      const result = await AuthService.isUsernameAvailable('takenusername');

      expect(result).toBe(false);
    });
  });

  describe('validateEmail', () => {
    it('should return true for valid email', () => {
      expect(AuthService.validateEmail('test@example.com')).toBe(true);
      expect(AuthService.validateEmail('user.name+tag@domain.co.uk')).toBe(true);
    });

    it('should return false for invalid email', () => {
      expect(AuthService.validateEmail('invalid-email')).toBe(false);
      expect(AuthService.validateEmail('test@')).toBe(false);
      expect(AuthService.validateEmail('@example.com')).toBe(false);
      expect(AuthService.validateEmail('')).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('should return valid for strong password', () => {
      const result = AuthService.validatePassword('StrongPass123');
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid for weak password', () => {
      const result = AuthService.validatePassword('weak');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters long');
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should validate all password requirements', () => {
      const testCases = [
        {
          password: 'short',
          expectedErrors: [
            'Password must be at least 8 characters long',
            'Password must contain at least one uppercase letter',
            'Password must contain at least one number',
          ],
        },
        {
          password: 'nouppercase123',
          expectedErrors: ['Password must contain at least one uppercase letter'],
        },
        {
          password: 'NOLOWERCASE123',
          expectedErrors: ['Password must contain at least one lowercase letter'],
        },
        {
          password: 'NoNumbers',
          expectedErrors: ['Password must contain at least one number'],
        },
      ];

      testCases.forEach(({ password, expectedErrors }) => {
        const result = AuthService.validatePassword(password);
        expect(result.isValid).toBe(false);
        expectedErrors.forEach(error => {
          expect(result.errors).toContain(error);
        });
      });
    });
  });
});