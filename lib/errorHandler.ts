/**
 * Centralized error handling utilities
 * Maps database and API errors to safe, user-friendly messages
 */

interface PostgresError {
  code?: string;
  message?: string;
  details?: string;
}

/**
 * Maps database error codes to user-friendly messages
 * Prevents leaking internal database details to users
 */
export const getSafeErrorMessage = (error: unknown): string => {
  if (!error) return 'An error occurred. Please try again.';

  const err = error as PostgresError;
  const message = err.message?.toLowerCase() || '';
  const code = err.code || '';

  // Duplicate key violations
  if (code === '23505' || message.includes('duplicate')) {
    if (message.includes('username')) {
      return 'This username is already taken. Please choose another.';
    }
    if (message.includes('email')) {
      return 'This email is already registered.';
    }
    return 'This value already exists. Please choose another.';
  }

  // Foreign key violations
  if (code === '23503') {
    return 'Invalid reference. Please refresh and try again.';
  }

  // Check constraint violations
  if (code === '23514' || message.includes('check constraint')) {
    if (message.includes('bio_length')) {
      return 'Bio must be less than 500 characters.';
    }
    if (message.includes('username_format')) {
      return 'Username must be 3-20 characters and contain only letters, numbers, and underscores.';
    }
    if (message.includes('full_name_length')) {
      return 'Full name must be between 2 and 100 characters.';
    }
    if (message.includes('title_length')) {
      return 'Title must be less than 100 characters.';
    }
    if (message.includes('description_length')) {
      return 'Description must be less than 2000 characters.';
    }
    if (message.includes('content_length')) {
      return 'Content must be less than 5000 characters.';
    }
    if (message.includes('proof_note_length')) {
      return 'Proof note must be less than 500 characters.';
    }
    if (message.includes('commitment_note_length')) {
      return 'Commitment note must be less than 1000 characters.';
    }
    return 'Input validation failed. Please check your data.';
  }

  // Not null violations
  if (code === '23502') {
    return 'Required field is missing. Please fill in all required fields.';
  }

  // Auth-specific errors
  if (message.includes('invalid login credentials')) {
    return 'Invalid email or password.';
  }
  if (message.includes('user already registered')) {
    return 'This email is already registered. Please sign in instead.';
  }
  if (message.includes('email not confirmed')) {
    return 'Please check your email and confirm your account.';
  }
  if (message.includes('invalid jwt') || message.includes('jwt expired')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (message.includes('rate limit')) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  // Storage errors
  if (message.includes('storage') || message.includes('upload')) {
    return 'File upload failed. Please try again.';
  }
  if (message.includes('file too large') || message.includes('payload too large')) {
    return 'File is too large. Maximum size is 5MB.';
  }

  // Network errors
  if (message.includes('network') || message.includes('fetch')) {
    return 'Network error. Please check your connection and try again.';
  }

  // Default safe message
  return 'Something went wrong. Please try again.';
};

/**
 * Logs error details in development mode only
 * In production, errors are silently swallowed for security
 */
export const logError = (context: string, error: unknown): void => {
  if (import.meta.env.DEV) {
    console.error(`[${context}]`, error);
  }
  // In production, could send to error tracking service
  // But never log to client console
};
