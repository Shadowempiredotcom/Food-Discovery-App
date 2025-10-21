import { AppError } from '@/types';

// Authentication error codes
export const AUTH_ERROR_CODES = {
  INVALID_CREDENTIALS: 'invalid_credentials',
  USER_NOT_FOUND: 'user_not_found',
  EMAIL_ALREADY_EXISTS: 'email_already_exists',
  USERNAME_ALREADY_EXISTS: 'username_already_exists',
  WEAK_PASSWORD: 'weak_password',
  INVALID_EMAIL: 'invalid_email',
  EMAIL_NOT_CONFIRMED: 'email_not_confirmed',
  NETWORK_ERROR: 'network_error',
  SESSION_EXPIRED: 'session_expired',
  UNAUTHORIZED: 'unauthorized',
  RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
  UNKNOWN_ERROR: 'unknown_error',
} as const;

// User-friendly error messages
export const AUTH_ERROR_MESSAGES = {
  [AUTH_ERROR_CODES.INVALID_CREDENTIALS]: 'Invalid email or password. Please try again.',
  [AUTH_ERROR_CODES.USER_NOT_FOUND]: 'No account found with this email address.',
  [AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS]: 'An account with this email already exists.',
  [AUTH_ERROR_CODES.USERNAME_ALREADY_EXISTS]: 'This username is already taken.',
  [AUTH_ERROR_CODES.WEAK_PASSWORD]: 'Password is too weak. Please choose a stronger password.',
  [AUTH_ERROR_CODES.INVALID_EMAIL]: 'Please enter a valid email address.',
  [AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED]: 'Please check your email and confirm your account.',
  [AUTH_ERROR_CODES.NETWORK_ERROR]: 'Network error. Please check your connection and try again.',
  [AUTH_ERROR_CODES.SESSION_EXPIRED]: 'Your session has expired. Please sign in again.',
  [AUTH_ERROR_CODES.UNAUTHORIZED]: 'You are not authorized to perform this action.',
  [AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED]: 'Too many attempts. Please wait a moment and try again.',
  [AUTH_ERROR_CODES.UNKNOWN_ERROR]: 'An unexpected error occurred. Please try again.',
} as const;

export class AuthErrorHandler {
  /**
   * Parse Supabase auth error and return standardized error
   */
  static parseSupabaseError(error: any): AppError {
    const message = error?.message?.toLowerCase() || '';
    
    // Map common Supabase errors to our error codes
    if (message.includes('invalid login credentials')) {
      return {
        code: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CREDENTIALS],
        details: error,
      };
    }

    if (message.includes('user not found')) {
      return {
        code: AUTH_ERROR_CODES.USER_NOT_FOUND,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.USER_NOT_FOUND],
        details: error,
      };
    }

    if (message.includes('user already registered')) {
      return {
        code: AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS],
        details: error,
      };
    }

    if (message.includes('password') && message.includes('weak')) {
      return {
        code: AUTH_ERROR_CODES.WEAK_PASSWORD,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.WEAK_PASSWORD],
        details: error,
      };
    }

    if (message.includes('email') && message.includes('invalid')) {
      return {
        code: AUTH_ERROR_CODES.INVALID_EMAIL,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_EMAIL],
        details: error,
      };
    }

    if (message.includes('email not confirmed')) {
      return {
        code: AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED],
        details: error,
      };
    }

    if (message.includes('network') || message.includes('fetch')) {
      return {
        code: AUTH_ERROR_CODES.NETWORK_ERROR,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.NETWORK_ERROR],
        details: error,
      };
    }

    if (message.includes('jwt') || message.includes('token')) {
      return {
        code: AUTH_ERROR_CODES.SESSION_EXPIRED,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.SESSION_EXPIRED],
        details: error,
      };
    }

    if (message.includes('rate limit') || message.includes('too many')) {
      return {
        code: AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED,
        message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED],
        details: error,
      };
    }

    // Default to unknown error
    return {
      code: AUTH_ERROR_CODES.UNKNOWN_ERROR,
      message: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.UNKNOWN_ERROR],
      details: error,
    };
  }

  /**
   * Get user-friendly error message
   */
  static getErrorMessage(errorCode: string): string {
    return AUTH_ERROR_MESSAGES[errorCode as keyof typeof AUTH_ERROR_MESSAGES] || 
           AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.UNKNOWN_ERROR];
  }

  /**
   * Check if error is recoverable (user can retry)
   */
  static isRecoverableError(errorCode: string): boolean {
    const recoverableErrors = [
      AUTH_ERROR_CODES.NETWORK_ERROR,
      AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED,
      AUTH_ERROR_CODES.UNKNOWN_ERROR,
    ];

    return recoverableErrors.includes(errorCode as any);
  }

  /**
   * Check if error requires user action
   */
  static requiresUserAction(errorCode: string): boolean {
    const actionRequiredErrors = [
      AUTH_ERROR_CODES.INVALID_CREDENTIALS,
      AUTH_ERROR_CODES.WEAK_PASSWORD,
      AUTH_ERROR_CODES.INVALID_EMAIL,
      AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED,
      AUTH_ERROR_CODES.SESSION_EXPIRED,
    ];

    return actionRequiredErrors.includes(errorCode as any);
  }

  /**
   * Get suggested action for error
   */
  static getSuggestedAction(errorCode: string): string {
    switch (errorCode) {
      case AUTH_ERROR_CODES.INVALID_CREDENTIALS:
        return 'Please check your email and password and try again.';
      case AUTH_ERROR_CODES.EMAIL_ALREADY_EXISTS:
        return 'Try signing in instead, or use a different email address.';
      case AUTH_ERROR_CODES.USERNAME_ALREADY_EXISTS:
        return 'Please choose a different username.';
      case AUTH_ERROR_CODES.WEAK_PASSWORD:
        return 'Use at least 8 characters with uppercase, lowercase, and numbers.';
      case AUTH_ERROR_CODES.INVALID_EMAIL:
        return 'Please enter a valid email address.';
      case AUTH_ERROR_CODES.EMAIL_NOT_CONFIRMED:
        return 'Check your email inbox and click the confirmation link.';
      case AUTH_ERROR_CODES.NETWORK_ERROR:
        return 'Check your internet connection and try again.';
      case AUTH_ERROR_CODES.SESSION_EXPIRED:
        return 'Please sign in again to continue.';
      case AUTH_ERROR_CODES.RATE_LIMIT_EXCEEDED:
        return 'Please wait a few minutes before trying again.';
      default:
        return 'Please try again or contact support if the problem persists.';
    }
  }
}

export default AuthErrorHandler;