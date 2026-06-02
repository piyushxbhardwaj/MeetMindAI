import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { traceStorage } from '../utils/trace-context';
import { logger } from '../config/logger';

export function traceMiddleware(req: Request, res: Response, next: NextFunction): void {
  const headerTraceId = req.headers['x-trace-id'] || req.headers['X-Trace-Id'];
  const traceId = typeof headerTraceId === 'string' ? headerTraceId : randomUUID();

  // Set the response header
  res.setHeader('X-Trace-Id', traceId);

  // Bind the traceId to AsyncLocalStorage
  traceStorage.run({ traceId }, () => {
    const startTime = Date.now();

    // Log the request arrival
    logger.info(`Incoming request: ${req.method} ${req.originalUrl}`, {
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
    });

    // Monitor when the response is completed
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      logger.info(`Request completed: ${req.method} ${req.originalUrl} ${res.statusCode} in ${duration}ms`, {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: duration,
      });
    });

    next();
  });
}
