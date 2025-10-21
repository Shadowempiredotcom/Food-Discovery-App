import { AuthErrorHandler, AUTH_ERROR_CODES, AUTH_ERROR_MESSAGES } from '../authErrors';

describe('AuthErrorHandler', () => {
  describe('parseSupabaseError', () => {
    it('should parse invalid login credentials error', () => {
      const supabaseError = {
        message: 'Invalid login credentials',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.INVALID_CREDENTIALS);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CREDENTIALS]);
      expect(result.details).toBe(supabaseError);
    });

    it('should parse user not found error', () => {
      const supabaseError = {
        message: 'User not found',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.USER_NOT_FOUND);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.USER_NOT_FOUND]);
    });

    it('should parse user already registered error', () => {
      const supabaseError = {
        message: 'User already registered',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS]);
    });

    it('should parse weak password error', () => {
      const supabaseError = {
        message: 'Password is too weak',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.WEAK_PASSWORD);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.WEAK_PASSWORD]);
    });

    it('should parse invalid email error', () => {
      const supabaseError = {
        message: 'Invalid email format',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.INVALID_EMAIL);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_EMAIL]);
    });

    it('should parse email not confirmed error', () => {
      const supabaseError = {
        message: 'Email not confirmed',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED]);
    });

    it('should parse network error', () => {
      const supabaseError = {
        message: 'Network error occurred',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.NETWORK_ERROR);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.NETWORK_ERROR]);
    });

    it('should parse JWT token error', () => {
      const supabaseError = {
        message: 'JWT token expired',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.SESSION_EXPIRED);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.SESSION_EXPIRED]);
    });

    it('should parse rate limit error', () => {
      const supabaseError = {
        message: 'Too many requests, rate limit exceeded',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED]);
    });

    it('should default to unknown error for unrecognized messages', () => {
      const supabaseError = {
        message: 'Some unknown error occurred',
      };

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.UNKNOWN_ERROR);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.UNKNOWN_ERROR]);
    });

    it('should handle errors without message', () => {
      const supabaseError = {};

      const result = AuthErrorHandler.parseSupabaseError(supabaseError);

      expect(result.code).toBe(AUTH_ERROR_CODES.UNKNOWN_ERROR);
      expect(result.message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.UNKNOWN_ERROR]);
    });

    it('should handle null/undefined errors', () => {
      const result1 = AuthErrorHandler.parseSupabaseError(null);
      const result2 = AuthErrorHandler.parseSupabaseError(undefined);

      expect(result1.code).toBe(AUTH_ERROR_CODES.UNKNOWN_ERROR);
      expect(result2.code).toBe(AUTH_ERROR_CODES.UNKNOWN_ERROR);
    });
  });

  describe('getErrorMessage', () => {
    it('should return correct message for known error codes', () => {
      const message = AuthErrorHandler.getErrorMessage(AUTH_ERROR_CODES.INVALID_CREDENTIALS);
      expect(message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CREDENTIALS]);
    });

    it('should return default message for unknown error codes', () => {
      const message = AuthErrorHandler.getErrorMessage('unknown_code');
      expect(message).toBe(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.UNKNOWN_ERROR]);
    });
  });

  describe('isRecoverableError', () => {
    it('should return true for recoverable errors', () => {
      expect(AuthErrorHandler.isRecoverableError(AUTH_ERROR_CODES.NETWORK_ERROR)).toBe(true);
      expect(AuthErrorHandler.isRecoverableError(AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED)).toBe(true);
      expect(AuthErrorHandler.isRecoverableError(AUTH_ERROR_CODES.UNKNOWN_ERROR)).toBe(true);
    });

    it('should return false for non-recoverable errors', () => {
      expect(AuthErrorHandler.isRecoverableError(AUTH_ERROR_CODES.INVALID_CREDENTIALS)).toBe(false);
      expect(AuthErrorHandler.isRecoverableError(AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS)).toBe(false);
      expect(AuthErrorHandler.isRecoverableError(AUTH_ERROR_CODES.WEAK_PASSWORD)).toBe(false);
    });
  });

  describe('requiresUserAction', () => {
    it('should return true for errors requiring user action', () => {
      expect(AuthErrorHandler.requiresUserAction(AUTH_ERROR_CODES.INVALID_CREDENTIALS)).toBe(true);
      expect(AuthErrorHandler.requiresUserAction(AUTH_ERROR_CODES.WEAK_PASSWORD)).toBe(true);
      expect(AuthErrorHandler.requiresUserAction(AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED)).toBe(true);
    });

    it('should return false for errors not requiring user action', () => {
      expect(AuthErrorHandler.requiresUserAction(AUTH_ERROR_CODES.NETWORK_ERROR)).toBe(false);
      expect(AuthErrorHandler.requiresUserAction(AUTH_ERROR_CODES.UNKNOWN_ERROR)).toBe(false);
    });
  });

  describe('getSuggestedAction', () => {
    it('should return appropriate suggestions for different error codes', () => {
      const suggestions = [
        {
          code: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
          expectedText: 'Please check your email and password and try again.',
        },
        {
          code: AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS,
          expectedText: 'Try signing in instead, or use a different email address.',
        },
        {
          code: AUTH_ERROR_CODES.WEAK_PASSWORD,
          expectedText: 'Use at least 8 characters with uppercase, lowercase, and numbers.',
        },
        {
          code: AUTH_ERROR_CODES.NETWORK_ERROR,
          expectedText: 'Check your internet connection and try again.',
        },
      ];

      suggestions.forEach(({ code, expectedText }) => {
        const suggestion = AuthErrorHandler.getSuggestedAction(code);
        expect(suggestion).toBe(expectedText);
      });
    });

    it('should return default suggestion for unknown error codes', () => {
      const suggestion = AuthErrorHandler.getSuggestedAction('unknown_code');
      expect(suggestion).toBe('Please try again or contact support if the problem persists.');
    });
  });
});