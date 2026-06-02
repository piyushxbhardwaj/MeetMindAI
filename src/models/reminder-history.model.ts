import { Schema, model, Document, Types } from 'mongoose';

export interface IReminderHistory extends Document {
  actionItemId: Types.ObjectId;
  sentTo: string; // email or Telegram chat ID
  method: 'TELEGRAM' | 'EMAIL';
  status: 'SUCCESS' | 'FAILED';
  errorDetails?: string;
  sentAt: Date;
}

const reminderHistorySchema = new Schema<IReminderHistory>(
  {
    actionItemId: {
      type: Schema.Types.ObjectId,
      ref: 'ActionItem',
      required: true,
    },
    sentTo: {
      type: String,
      required: true,
      trim: true,
    },
    method: {
      type: String,
      enum: ['TELEGRAM', 'EMAIL'],
      required: true,
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED'],
      required: true,
    },
    errorDetails: {
      type: String,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

reminderHistorySchema.index({ actionItemId: 1 });
reminderHistorySchema.index({ sentAt: -1 });

export const ReminderHistory = model<IReminderHistory>('ReminderHistory', reminderHistorySchema);
