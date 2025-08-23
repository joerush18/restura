/**
 * Centralized error handling utility
 */

export class AppError extends Error {
  constructor(
    message: string,
    public code?: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Log error safely without console statements
 * In production, this could send to a logging service
 */
export function logError(error: unknown, context?: string): void {
  // In development, we might want to see errors
  if (process.env.NODE_ENV === "development") {
    // Use console.error only in development
    // eslint-disable-next-line no-console
    console.error(context ? `[${context}]` : "[Error]", error);
  }

  // In production, send to logging service (Sentry, LogRocket, etc.)
  // if (process.env.NODE_ENV === 'production') {
  //   sendToLoggingService(error, context);
  // }
}

/**
 * Handle API errors with proper fallback
 */
export function handleApiError(
  error: unknown,
  fallbackMessage = "An error occurred"
): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return fallbackMessage;
}

/**
 * Safe async operation with error handling
 */
export async function safeAsync<T>(
  operation: () => Promise<T>,
  fallback: T,
  context?: string
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    logError(error, context);
    return fallback;
  }
}
