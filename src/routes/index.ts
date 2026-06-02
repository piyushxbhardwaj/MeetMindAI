import { Router, Request, Response } from 'express';
import { AuthController, registerSchema, loginSchema, telegramSchema } from '../auth/auth.controller';
import { MeetingsController, createMeetingSchema } from '../meetings/meetings.controller';
import { ActionItemsController, createActionItemSchema, updateStatusSchema } from '../action-items/action-items.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { env } from '../config/env';
import { reminderScheduler } from '../reminders/scheduler';
import { sendSuccess } from '../utils/response';

const router = Router();

const authController = new AuthController();
const meetingsController = new MeetingsController();
const actionItemsController = new ActionItemsController();

// Home / Welcome Route
router.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "MeetMind-AI API is running 🚀",
    docs: "/docs",
    health: "/health"
  });
});

// Health Check Endpoint
router.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'UP' });
});

// Evaluation Endpoint
router.get('/api/evaluation', (req: Request, res: Response) => {
  res.status(200).json({
    candidateName: env.CANDIDATE_NAME,
    email: env.CANDIDATE_EMAIL,
    repositoryUrl: env.REPOSITORY_URL,
    deployedUrl: env.DEPLOYED_URL,
    externalIntegration: 'Telegram Bot API',
    features: [
      'JWT Authentication & Protected Routes',
      'Meeting Management with pagination and optional participants/title filtering',
      'Grounded AI Meeting Analysis using Gemini API with exact transcript citation verification',
      'Action Item tracking (PENDING, IN_PROGRESS, COMPLETED) linked to meetings',
      'Hourly automated Reminder Scheduler using node-cron',
      'Direct integration with Telegram Bot API for real-time overdue alerts',
      'Centralized validation handling (Zod) and global error formatting',
      'Request traceability (Trace ID) propagating through AsyncLocalStorage into Winston JSON logs',
      'Swagger OpenAPI Interactive API Documentation'
    ]
  });
});

// Authentication Routes
router.post('/api/auth/register', validate({ body: registerSchema }), authController.register);
router.post('/api/auth/login', validate({ body: loginSchema }), authController.login);

// User Profile Telegram linkage (Protected)
router.patch('/api/users/telegram', authMiddleware, validate({ body: telegramSchema }), authController.updateTelegram);

// Meeting Routes (Protected)
router.post('/api/meetings', authMiddleware, validate({ body: createMeetingSchema }), meetingsController.create);
router.get('/api/meetings', authMiddleware, meetingsController.list);
router.get('/api/meetings/:id', authMiddleware, meetingsController.getById);
router.post('/api/meetings/:id/analyze', authMiddleware, meetingsController.analyze);

// Action Item Routes (Protected)
router.post('/api/action-items', authMiddleware, validate({ body: createActionItemSchema }), actionItemsController.create);
router.patch('/api/action-items/:id/status', authMiddleware, validate({ body: updateStatusSchema }), actionItemsController.updateStatus);
router.get('/api/action-items', authMiddleware, actionItemsController.list);
router.get('/api/action-items/overdue', authMiddleware, actionItemsController.listOverdue);

// Manual trigger for testing reminder cron check (Protected)
router.post('/api/reminders/trigger', authMiddleware, async (req: Request, res: Response, next) => {
  try {
    const stats = await reminderScheduler.runReminderCheck();
    sendSuccess(res, {
      message: 'Reminder run completed manually',
      stats,
    }, 200);
  } catch (error) {
    next(error);
  }
});

export default router;
