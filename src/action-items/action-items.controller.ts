import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ActionItemsService } from './action-items.service';
import { sendSuccess } from '../utils/response';
import { AppError } from '../utils/errors';

export const createActionItemSchema = z.object({
  title: z.string().min(1, 'Action item title is required').max(200),
  description: z.string().optional(),
  assignee: z.string().email('Invalid assignee email address'),
  dueDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid due date format',
  }),
  meetingId: z.string().optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED'], {
    errorMap: () => ({ message: 'Status must be PENDING, IN_PROGRESS, or COMPLETED' }),
  }),
});

export const getActionItemsQuerySchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']).optional(),
  assignee: z.string().email('Invalid assignee email').optional(),
  meetingId: z.string().optional(),
});

export class ActionItemsController {
  private actionItemsService: ActionItemsService;

  constructor() {
    this.actionItemsService = new ActionItemsService();
  }

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const data = await this.actionItemsService.createActionItem(req.user.id, {
        title: req.body.title,
        description: req.body.description,
        assignee: req.body.assignee,
        dueDate: new Date(req.body.dueDate),
        meetingId: req.body.meetingId,
      });
      sendSuccess(res, data, 201);
    } catch (error) {
      next(error);
    }
  };

  public updateStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const { id } = req.params;
      const { status } = req.body;
      const data = await this.actionItemsService.updateActionItemStatus(req.user.id, id, status);
      sendSuccess(res, data, 200);
    } catch (error) {
      next(error);
    }
  };

  public list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const query = getActionItemsQuerySchema.parse(req.query);
      const data = await this.actionItemsService.getActionItems(req.user.id, {
        status: query.status,
        assignee: query.assignee,
        meetingId: query.meetingId,
      });
      sendSuccess(res, data, 200);
    } catch (error) {
      next(error);
    }
  };

  public listOverdue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const data = await this.actionItemsService.getOverdueActionItems(req.user.id);
      sendSuccess(res, data, 200);
    } catch (error) {
      next(error);
    }
  };
}
