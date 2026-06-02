import { Schema, model, Document, Types } from 'mongoose';

export interface ITranscriptLine {
  timestamp: string; // e.g. "00:10"
  speaker: string;   // e.g. "Alice"
  text: string;      // e.g. "Let's launch next Friday."
}

export interface ICitation {
  timestamp: string;
}

export interface IInsight {
  text: string;
  citations: ICitation[];
}

export interface IActionItemInsight extends IInsight {
  assignee: string | null;
}

export interface IMeetingAnalysis {
  summary: IInsight[];
  decisions: IInsight[];
  actionItems: IActionItemInsight[];
  followUpSuggestions: IInsight[];
  analyzedAt: Date;
}

export interface IMeeting extends Document {
  title: string;
  participants: string[]; // Email list
  meetingDate: Date;
  transcript: ITranscriptLine[];
  ownerId: Types.ObjectId; // User who owns the meeting
  analysis?: IMeetingAnalysis;
  createdAt: Date;
  updatedAt: Date;
}

const citationSchema = new Schema<ICitation>({
  timestamp: { type: String, required: true },
}, { _id: false });

const insightSchema = new Schema<IInsight>({
  text: { type: String, required: true },
  citations: { type: [citationSchema], default: [] },
}, { _id: false });

const actionItemInsightSchema = new Schema<IActionItemInsight>({
  text: { type: String, required: true },
  assignee: { type: String, default: null },
  citations: { type: [citationSchema], default: [] },
}, { _id: false });

const meetingAnalysisSchema = new Schema<IMeetingAnalysis>({
  summary: { type: [insightSchema], default: [] },
  decisions: { type: [insightSchema], default: [] },
  actionItems: { type: [actionItemInsightSchema], default: [] },
  followUpSuggestions: { type: [insightSchema], default: [] },
  analyzedAt: { type: Date, default: Date.now },
}, { _id: false });

const transcriptLineSchema = new Schema<ITranscriptLine>({
  timestamp: { type: String, required: true },
  speaker: { type: String, required: true },
  text: { type: String, required: true },
}, { _id: false });

const meetingSchema = new Schema<IMeeting>(
  {
    title: {
      type: String,
      required: [true, 'Meeting title is required'],
      trim: true,
    },
    participants: {
      type: [String],
      default: [],
      validate: {
        validator: function (emails: string[]) {
          return emails.every((email) => /\S+@\S+\.\S+/.test(email));
        },
        message: 'One or more participant emails are invalid',
      },
    },
    meetingDate: {
      type: Date,
      required: [true, 'Meeting date is required'],
    },
    transcript: {
      type: [transcriptLineSchema],
      required: [true, 'Transcript array is required'],
      validate: {
        validator: function (val: ITranscriptLine[]) {
          return val.length > 0;
        },
        message: 'Transcript must have at least one entry',
      },
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    analysis: {
      type: meetingAnalysisSchema,
    },
  },
  {
    timestamps: true,
  }
);

// Index to search meetings by title or participants
meetingSchema.index({ title: 'text' });
meetingSchema.index({ ownerId: 1, meetingDate: -1 });

export const Meeting = model<IMeeting>('Meeting', meetingSchema);
