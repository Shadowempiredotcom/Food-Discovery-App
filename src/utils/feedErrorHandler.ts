import { Alert } from 'react-native';

export interface FeedError {
  type: 'network' | 'location' | 'permission' | 'server' | 'cache' | 'unknown';
  message: string;
  code?: string;
  retryable: boolean;
  userMessage: string;
  actionMessage?: string;
}

export class FeedErrorHandler {
  /**
   * Parse and categorize feed-related errors
   */
  static parseError(error: any): FeedError {
    const errorMessage = error?.message || error?.toString() || 'Unknown error';
    const errorCode = error?.code || error?.status?.toString();

    // Network errors
    if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorCode === 'NETWORK_ERROR') {
      return {
        type: 'network',
        message: errorMessage,
        code: errorCode,
        retryable: true,
        userMessage: 'Unable to connect to the server. Please check your internet connection.',
        actionMessage: 'Retry',
      };
    }

    // Location errors
    if (errorMessage.includes('location') || errorMessage.includes('GPS') || errorCode === 'LOCATION_ERROR') {
      return {
        type: 'location',
        message: errorMessage,
        code: errorCode,
        retryable: true,
        userMessage: 'Unable to get your location. Please enable location services.',
        actionMessage: 'Enable Location',
      };
    }

    // Permission errors
    if (errorMessage.includes('permission') || errorMessage.includes('denied') || errorCode === 'PERMISSION_DENIED') {
      return {
        type: 'permission',
        message: errorMessage,
        code: errorCode,
        retryable: true,
        userMessage: 'Permission required to access this feature.',
        actionMessage: 'Grant Permission',
      };
    }

    // Server errors
    if (errorCode && (errorCode.startsWith('5') || errorCode === '500' || errorCode === '502' || errorCode === '503')) {
      return {
        type: 'server',
        message: errorMessage,
        code: errorCode,
        retryable: true,
        userMessage: 'Server is temporarily unavailable. Please try again later.',
        actionMessage: 'Retry',
      };
    }

    // Cache errors
    if (errorMessage.includes('cache') || errorMessage.includes('storage')) {
      return {
        type: 'cache',
        message: errorMessage,
        code: errorCode,
        retryable: true,
        userMessage: 'There was an issue with local data. Clearing cache may help.',
        actionMessage: 'Clear Cache',
      };
    }

    // Default unknown error
    return {
      type: 'unknown',
      message: errorMessage,
      code: errorCode,
      retryable: true,
      userMessage: 'Something went wrong. Please try again.',
      actionMessage: 'Retry',
    };
  }

  /**
   * Show user-friendly error alert with appropriate actions
   */
  static showErrorAlert(
    error: any,
    onRetry?: () => void,
    onAction?: () => void
  ): void {
    const feedError = this.parseError(error);
    
    const buttons: any[] = [
      { text: 'Cancel', style: 'cancel' },
    ];

    if (feedError.retryable && onRetry) {
      buttons.push({
        text: feedError.actionMessage || 'Retry',
        onPress: onRetry,
      });
    }

    if (onAction) {
      buttons.push({
        text: 'Settings',
        onPress: onAction,
      });
    }

    Alert.alert(
      this.getErrorTitle(feedError.type),
      feedError.userMessage,
      buttons
    );
  }

  /**
   * Get appropriate error title based on error type
   */
  private static getErrorTitle(errorType: FeedError['type']): string {
    switch (errorType) {
      case 'network':
        return 'Connection Error';
      case 'location':
        return 'Location Error';
      case 'permission':
        return 'Permission Required';
      case 'server':
        return 'Server Error';
      case 'cache':
        return 'Storage Error';
      default:
        return 'Error';
    }
  }

  /**
   * Get retry strategy based on error type
   */
  static getRetryStrategy(error: any): {
    shouldRetry: boolean;
    retryDelay: number;
    maxRetries: number;
  } {
    const feedError = this.parseError(error);

    switch (feedError.type) {
      case 'network':
        return {
          shouldRetry: true,
          retryDelay: 2000, // 2 seconds
          maxRetries: 3,
        };
      case 'server':
        return {
          shouldRetry: true,
          retryDelay: 5000, // 5 seconds
          maxRetries: 2,
        };
      case 'location':
        return {
          shouldRetry: true,
          retryDelay: 1000, // 1 second
          maxRetries: 2,
        };
      case 'cache':
        return {
          shouldRetry: true,
          retryDelay: 500, // 0.5 seconds
          maxRetries: 1,
        };
      default:
        return {
          shouldRetry: feedError.retryable,
          retryDelay: 1000,
          maxRetries: 1,
        };
    }
  }

  /**
   * Check if error indicates offline state
   */
  static isOfflineError(error: any): boolean {
    const feedError = this.parseError(error);
    return feedError.type === 'network' && 
           (feedError.message.includes('offline') || 
            feedError.message.includes('no internet') ||
            feedError.code === 'NETWORK_ERROR');
  }

  /**
   * Get fallback message for offline state
   */
  static getOfflineMessage(): string {
    return 'You are currently offline. Showing cached content.';
  }

  /**
   * Log error for debugging (in development) or analytics (in production)
   */
  static logError(error: any, context: string): void {
    const feedError = this.parseError(error);
    
    if (__DEV__) {
      console.error(`Feed Error [${context}]:`, {
        type: feedError.type,
        message: feedError.message,
        code: feedError.code,
        originalError: error,
      });
    } else {
      // In production, you might want to send this to an analytics service
      // Analytics.logError('feed_error', {
      //   type: feedError.type,
      //   context,
      //   code: feedError.code,
      // });
    }
  }

  /**
   * Create error boundary fallback for feed components
   */
  static createErrorBoundaryFallback(
    onRetry: () => void,
    onGoBack?: () => void
  ) {
    return {
      title: 'Something went wrong',
      message: 'There was an error loading the feed. Please try again.',
      primaryAction: {
        text: 'Retry',
        onPress: onRetry,
      },
      secondaryAction: onGoBack ? {
        text: 'Go Back',
        onPress: onGoBack,
      } : undefined,
    };
  }
}

export default FeedErrorHandler;