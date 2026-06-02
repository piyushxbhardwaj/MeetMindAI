export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'BAD_REQUEST'
  | 'INTERNAL_SERVER_ERROR';

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: any;

  constructor(code: ErrorCode, statusCode: number, message: string, details?: any) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: any): AppError {
    return new AppError('BAD_REQUEST', 400, message, details);
  }

  static validation(message: string, details?: any): AppError {
    return new AppError('VALIDATION_ERROR', 400, message, details);
  }

  static unauthorized(message: string): AppError {
    return new AppError('UNAUTHORIZED', 401, message);
  }

  static forbidden(message: string): AppError {
    return new AppError('FORBIDDEN', 403, message);
  }

  static notFound(message: string): AppError {
    return new AppError('NOT_FOUND', 404, message);
  }

  static conflict(message: string): AppError {
    return new AppError('CONFLICT', 409, message);
  }

  static internal(message: string, details?: any): AppError {
    return new AppError('INTERNAL_SERVER_ERROR', 500, message, details);
  }
}
