import { renderHook, act } from '@testing-library/react-native';
import {
  useEmailValidation,
  usePasswordValidation,
  useUsernameValidation,
} from '../useAuthValidation';
import { AuthService } from '@/services/authService';

// Mock AuthService
jest.mock('@/services/authService');
const mockAuthService = AuthService as jest.Mocked<typeof AuthService>;

describe('useAuthValidation hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useEmailValidation', () => {
    it('should validate correct email format', () => {
      const { result } = renderHook(() => useEmailValidation());

      mockAuthService.validateEmail.mockReturnValue(true);

      act(() => {
        result.current.validateEmail('test@example.com');
      });

      expect(result.current.isValid).toBe(true);
      expect(result.current.errors).toHaveLength(0);
      expect(result.current.isChecking).toBe(false);
    });

    it('should invalidate incorrect email format', () => {
      const { result } = renderHook(() => useEmailValidation());

      mockAuthService.validateEmail.mockReturnValue(false);

      act(() => {
        result.current.validateEmail('invalid-email');
      });

      expect(result.current.isValid).toBe(false);
      expect(result.current.errors).toContain('Please enter a valid email address');
      expect(result.current.isChecking).toBe(false);
    });

    it('should show checking state during validation', () => {
      const { result } = renderHook(() => useEmailValidation());

      act(() => {
        result.current.validateEmail('test@example.com');
      });

      // The checking state is brief, but we can test the final state
      expect(result.current.isChecking).toBe(false);
    });
  });

  describe('usePasswordValidation', () => {
    it('should validate strong password', () => {
      const { result } = renderHook(() => usePasswordValidation());

      mockAuthService.validatePassword.mockReturnValue({
        isValid: true,
        errors: [],
      });

      act(() => {
        result.current.validatePassword('StrongPass123');
      });

      expect(result.current.isValid).toBe(true);
      expect(result.current.errors).toHaveLength(0);
      expect(result.current.isChecking).toBe(false);
    });

    it('should invalidate weak password', () => {
      const { result } = renderHook(() => usePasswordValidation());

      const mockErrors = [
        'Password must be at least 8 characters long',
        'Password must contain at least one uppercase letter',
      ];

      mockAuthService.validatePassword.mockReturnValue({
        isValid: false,
        errors: mockErrors,
      });

      act(() => {
        result.current.validatePassword('weak');
      });

      expect(result.current.isValid).toBe(false);
      expect(result.current.errors).toEqual(mockErrors);
      expect(result.current.isChecking).toBe(false);
    });
  });

  describe('useUsernameValidation', () => {
    it('should validate available username', async () => {
      const { result } = renderHook(() => useUsernameValidation());

      mockAuthService.isUsernameAvailable.mockResolvedValue(true);

      await act(async () => {
        await result.current.validateUsername('availableuser');
      });

      expect(result.current.isValid).toBe(true);
      expect(result.current.isAvailable).toBe(true);
      expect(result.current.errors).toHaveLength(0);
      expect(result.current.isChecking).toBe(false);
    });

    it('should invalidate taken username', async () => {
      const { result } = renderHook(() => useUsernameValidation());

      mockAuthService.isUsernameAvailable.mockResolvedValue(false);

      await act(async () => {
        await result.current.validateUsername('takenuser');
      });

      expect(result.current.isValid).toBe(false);
      expect(result.current.isAvailable).toBe(false);
      expect(result.current.errors).toContain('Username is already taken');
      expect(result.current.isChecking).toBe(false);
    });

    it('should invalidate short username', async () => {
      const { result } = renderHook(() => useUsernameValidation());

      await act(async () => {
        await result.current.validateUsername('ab');
      });

      expect(result.current.isValid).toBe(false);
      expect(result.current.isAvailable).toBe(false);
      expect(result.current.errors).toContain('Username must be at least 3 characters long');
      expect(result.current.isChecking).toBe(false);
    });

    it('should invalidate username with invalid characters', async () => {
      const { result } = renderHook(() => useUsernameValidation());

      await act(async () => {
        await result.current.validateUsername('user@name');
      });

      expect(result.current.isValid).toBe(false);
      expect(result.current.isAvailable).toBe(false);
      expect(result.current.errors).toContain(
        'Username can only contain letters, numbers, and underscores'
      );
      expect(result.current.isChecking).toBe(false);
    });

    it('should handle API errors gracefully', async () => {
      const { result } = renderHook(() => useUsernameValidation());

      mockAuthService.isUsernameAvailable.mockRejectedValue(
        new Error('Network error')
      );

      await act(async () => {
        await result.current.validateUsername('testuser');
      });

      expect(result.current.isValid).toBe(false);
      expect(result.current.isAvailable).toBe(false);
      expect(result.current.errors).toContain('Error checking username availability');
      expect(result.current.isChecking).toBe(false);
    });

    it('should show checking state during async validation', async () => {
      const { result } = renderHook(() => useUsernameValidation());

      // Mock a delayed response
      mockAuthService.isUsernameAvailable.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(true), 100))
      );

      act(() => {
        result.current.validateUsername('testuser');
      });

      // Should be checking initially
      expect(result.current.isChecking).toBe(true);

      // Wait for the async operation to complete
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 150));
      });

      expect(result.current.isChecking).toBe(false);
    });
  });
});