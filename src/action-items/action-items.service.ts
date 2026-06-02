import { ActionItem, IActionItem, ActionItemStatus } from '../models/action-item.model';
import { AppError } from '../utils/errors';
import { Types } from 'mongoose';
import { logger } from '../config/logger';

export interface CreateActionItemInput {
  title: string;
  description?: string;
  assignee: string; // email
  dueDate: Date;
  meetingId?: string;
}

export interface GetActionItemsFilter {
  status?: ActionItemStatus;
  assignee?: string;
  meetingId?: string;
}

export class ActionItemsService {
  public async createActionItem(userId: string, input: CreateActionItemInput): Promise<IActionItem> {
    const actionItem = new ActionItem({
      title: input.title,
      description: input.description,
      assignee: input.assignee.toLowerCase(),
      dueDate: input.dueDate,
      meetingId: input.meetingId ? new Types.ObjectId(input.meetingId) : undefined,
      ownerId: new Types.ObjectId(userId),
    });

    await actionItem.save();
    logger.info(`Action Item created manually: ${actionItem._id} by user ${userId}`);
    return actionItem;
  }

  public async updateActionItemStatus(
    userId: string,
    actionItemId: string,
    status: ActionItemStatus
  ): Promise<IActionItem> {
    if (!Types.ObjectId.isValid(actionItemId)) {
      throw AppError.badRequest('Invalid action item ID format');
    }

    const actionItem = await ActionItem.findOne({
      _id: new Types.ObjectId(actionItemId),
      ownerId: new Types.ObjectId(userId),
    });

    if (!actionItem) {
      throw AppError.notFound('Action item not found or you do not have permission to modify it');
    }

    actionItem.status = status;
    await actionItem.save();
    
    logger.info(`Action Item status updated: ${actionItemId} set to ${status}`);
    return actionItem;
  }

  public async getActionItems(userId: string, filters: GetActionItemsFilter): Promise<IActionItem[]> {
    const query: any = { ownerId: new Types.ObjectId(userId) };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.assignee) {
      query.assignee = filters.assignee.toLowerCase();
    }

    if (filters.meetingId) {
      if (!Types.ObjectId.isValid(filters.meetingId)) {
        throw AppError.badRequest('Invalid meeting ID filter format');
      }
      query.meetingId = new Types.ObjectId(filters.meetingId);
    }

    return ActionItem.find(query).sort({ dueDate: 1 }).exec();
  }

  public async getOverdueActionItems(userId: string): Promise<IActionItem[]> {
    const currentTime = new Date();
    return ActionItem.find({
      ownerId: new Types.ObjectId(userId),
      status: { $ne: 'COMPLETED' },
      dueDate: { $lt: currentTime },
    })
      .sort({ dueDate: 1 })
      .exec();
  }
}
