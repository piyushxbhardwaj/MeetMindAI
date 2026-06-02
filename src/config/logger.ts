import winston from 'winston';
import { env } from './env';
import { getTraceId } from '../utils/trace-context';

const traceFormat = winston.format((info) => {
  const traceId = getTraceId();
  if (traceId) {
    info.traceId = traceId;
  }
  return info;
});

export const logger = winston.createLogger({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    traceFormat(),
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'meetmind-ai' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        traceFormat(),
        winston.format.timestamp(),
        env.NODE_ENV === 'development'
          ? winston.format.combine(
              winston.format.colorize(),
              winston.format.printf(({ timestamp, level, message, traceId, ...metadata }) => {
                const traceStr = traceId ? ` [Trace: ${traceId}]` : '';
                const metaStr = Object.keys(metadata).length ? ` ${JSON.stringify(metadata)}` : '';
                return `[${timestamp}] ${level}:${traceStr} ${message}${metaStr}`;
              })
            )
          : winston.format.json()
      ),
    }),
  ],
});
