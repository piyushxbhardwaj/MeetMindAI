import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { sendSuccess } from '../utils/response';
import { validate } from '../middleware/validation.middleware';
import { AppError } from '../utils/errors';

export const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const telegramSchema = z.object({
  telegramChatId: z.string().min(1, 'Telegram chat ID is required').max(50),
});

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, email, password } = req.body;
      const data = await this.authService.register(name, email, password);
      sendSuccess(res, data, 201);
    } catch (error) {
      next(error);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body;
      const data = await this.authService.login(email, password);
      sendSuccess(res, data, 200);
    } catch (error) {
      next(error);
    }
  };

  public updateTelegram = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const { telegramChatId } = req.body;
      await this.authService.updateTelegramChatId(req.user.id, telegramChatId);
      sendSuccess(res, { message: 'Telegram Chat ID updated successfully' }, 200);
    } catch (error) {
      next(error);
    }
  };
}
