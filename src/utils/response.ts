import { Response } from 'express';
import { getTraceId } from './trace-context';

export interface SuccessResponse<T> {
  traceId: string;
  success: true;
  data: T;
}

export interface ErrorResponse {
  traceId: string;
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

export function sendSuccess<T>(res: Response, data: T, statusCode: number = 200): Response {
  const traceId = getTraceId() || '';
  const response: SuccessResponse<T> = {
    traceId,
    success: true,
    data,
  };
  return res.status(statusCode).json(response);
}

export function sendError(
  res: Response,
  code: string,
  message: string,
  statusCode: number = 500,
  details?: any
): Response {
  const traceId = getTraceId() || '';
  const response: ErrorResponse = {
    traceId,
    success: false,
    error: {
      code,
      message,
      details,
    },
  };
  return res.status(statusCode).json(response);
}
