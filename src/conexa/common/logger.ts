/**
 * Simple logger utility for debugging and error reporting.
 * Can be extended later with log levels, custom transports, or external integrations.
 */
export class Logger {
  /**
   * Logs a debug message with optional attached data.
   * @param message - The message to log.
   * @param data - Optional data object to provide additional context.
   */
  debug(message: string, data?: any) {
    console.log(`[DEBUG] ${message}`, data);
  }

  /**
   * Logs an error message with optional attached data.
   * @param message - The error description to log.
   * @param data - Optional data object to provide additional context.
   */
  error(message: string, data?: any) {
    console.error(`[ERROR] ${message}`, data);
  }
}
