import { Schema, model, Document, Types } from 'mongoose';

export type ActionItemStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface IActionItem extends Document {
  title: string;
  description?: string;
  status: ActionItemStatus;
  assignee: string; // email address
  dueDate: Date;
  meetingId?: Types.ObjectId; // Optional meeting source
  ownerId: Types.ObjectId; // User who owns/created the action item
  createdAt: Date;
  updatedAt: Date;
}

const actionItemSchema = new Schema<IActionItem>(
  {
    title: {
      type: String,
      required: [true, 'Action item title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['PENDING', 'IN_PROGRESS', 'COMPLETED'],
        message: '{VALUE} is not a valid status',
      },
      default: 'PENDING',
    },
    assignee: {
      type: String,
      required: [true, 'Assignee email is required'],
      lowercase: true,
      trim: true,
      match: [/\S+@\S+\.\S+/, 'Please use a valid assignee email address'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    meetingId: {
      type: Schema.Types.ObjectId,
      ref: 'Meeting',
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
actionItemSchema.index({ ownerId: 1, status: 1 });
actionItemSchema.index({ assignee: 1 });
actionItemSchema.index({ meetingId: 1 });
actionItemSchema.index({ dueDate: 1 });

export const ActionItem = model<IActionItem>('ActionItem', actionItemSchema);
