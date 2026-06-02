import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';
import { logger } from '../config/logger';

export function errorMiddleware(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const method = req.method;
  const path = req.originalUrl;

  if (err instanceof AppError) {
    logger.warn(`Operational error: ${err.message}`, {
      method,
      path,
      statusCode: err.statusCode,
      code: err.code,
      details: err.details,
    });
    sendError(res, err.code, err.message, err.statusCode, err.details);
    return;
  }

  // Handle standard MongoDB / Mongoose ValidationError or CastError
  if (err.name === 'ValidationError') {
    logger.warn(`Mongoose validation error: ${err.message}`, { method, path });
    sendError(res, 'VALIDATION_ERROR', err.message, 400, err.errors);
    return;
  }

  if (err.name === 'CastError') {
    logger.warn(`Mongoose cast error: ${err.message}`, { method, path });
    sendError(res, 'VALIDATION_ERROR', `Invalid resource identifier: ${err.value}`, 400);
    return;
  }

  // Handle SyntaxError (for example, malformed JSON bodies)
  if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400 && 'body' in err) {
    logger.warn(`Malformed JSON payload: ${err.message}`, { method, path });
    sendError(res, 'VALIDATION_ERROR', 'Malformed JSON payload in request body', 400);
    return;
  }

  // Log unexpected errors with full stack trace
  logger.error(`Unhandled error: ${err.message}`, {
    method,
    path,
    stack: err.stack,
    errorDetails: err,
  });

  sendError(
    res,
    'INTERNAL_SERVER_ERROR',
    envValidateMessage(err.message),
    500
  );
}

function envValidateMessage(msg: string): string {
  // Hide details in production for security, but display in dev
  return process.env.NODE_ENV === 'production' ? 'An unexpected internal error occurred' : msg;
}
