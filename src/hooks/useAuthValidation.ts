import { useState, useEffect } from 'react';
import { AuthService } from '@/services/authService';

interface ValidationState {
  isValid: boolean;
  errors: string[];
  isChecking: boolean;
}

interface UseEmailValidationReturn extends ValidationState {
  validateEmail: (email: string) => void;
}

interface UsePasswordValidationReturn extends ValidationState {
  validatePassword: (password: string) => void;
}

interface UseUsernameValidationReturn extends ValidationState {
  validateUsername: (username: string) => void;
  isAvailable: boolean;
}

/**
 * Hook for email validation
 */
export function useEmailValidation(): UseEmailValidationReturn {
  const [state, setState] = useState<ValidationState>({
    isValid: false,
    errors: [],
    isChecking: false,
  });

  const validateEmail = (email: string) => {
    setState({ isChecking: true, isValid: false, errors: [] });

    const isValid = AuthService.validateEmail(email);
    const errors = isValid ? [] : ['Please enter a valid email address'];

    setState({
      isValid,
      errors,
      isChecking: false,
    });
  };

  return {
    ...state,
    validateEmail,
  };
}

/**
 * Hook for password validation
 */
export function usePasswordValidation(): UsePasswordValidationReturn {
  const [state, setState] = useState<ValidationState>({
    isValid: false,
    errors: [],
    isChecking: false,
  });

  const validatePassword = (password: string) => {
    setState({ isChecking: true, isValid: false, errors: [] });

    const validation = AuthService.validatePassword(password);

    setState({
      isValid: validation.isValid,
      errors: validation.errors,
      isChecking: false,
    });
  };

  return {
    ...state,
    validatePassword,
  };
}

/**
 * Hook for username validation and availability checking
 */
export function useUsernameValidation(): UseUsernameValidationReturn {
  const [state, setState] = useState<ValidationState & { isAvailable: boolean }>({
    isValid: false,
    errors: [],
    isChecking: false,
    isAvailable: false,
  });

  const validateUsername = async (username: string) => {
    if (!username || username.length < 3) {
      setState({
        isValid: false,
        errors: ['Username must be at least 3 characters long'],
        isChecking: false,
        isAvailable: false,
      });
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setState({
        isValid: false,
        errors: ['Username can only contain letters, numbers, and underscores'],
        isChecking: false,
        isAvailable: false,
      });
      return;
    }

    setState(prev => ({ ...prev, isChecking: true }));

    try {
      const isAvailable = await AuthService.isUsernameAvailable(username);
      
      setState({
        isValid: isAvailable,
        errors: isAvailable ? [] : ['Username is already taken'],
        isChecking: false,
        isAvailable,
      });
    } catch (error) {
      setState({
        isValid: false,
        errors: ['Error checking username availability'],
        isChecking: false,
        isAvailable: false,
      });
    }
  };

  return {
    ...state,
    validateUsername,
  };
}

/**
 * Hook for form validation with debouncing
 */
export function useFormValidation() {
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);

  const debounceValidation = (callback: () => void, delay: number = 500) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(callback, delay);
    setDebounceTimer(timer);
  };

  useEffect(() => {
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [debounceTimer]);

  return {
    debounceValidation,
  };
}