import express from 'express';
import cors from 'cors';
import { traceMiddleware } from './middleware/trace.middleware';
import { errorMiddleware } from './middleware/error.middleware';
import router from './routes';
import { setupSwagger } from './docs/swagger';

const app = express();

// Standard middlewares
app.use(cors());
app.use(express.json());

// Trace ID logging context middleware
app.use(traceMiddleware);

// OpenAPI Documentation Swagger page
setupSwagger(app);

// Application Routing
app.use(router);

// Centralized error handler (must be registered last)
app.use(errorMiddleware);

// Fallback for page not found (404)
app.use((req, res) => {
  res.status(404).json({
    traceId: res.getHeader('X-Trace-Id') || '',
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Resource not found: ${req.method} ${req.originalUrl}`,
    },
  });
});

export default app;
