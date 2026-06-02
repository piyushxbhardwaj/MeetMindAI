import { Meeting, IMeeting, ITranscriptLine, IMeetingAnalysis } from '../models/meeting.model';
import { ActionItem } from '../models/action-item.model';
import { AIService } from '../ai/ai.service';
import { AppError } from '../utils/errors';
import { Types } from 'mongoose';
import { logger } from '../config/logger';

export interface CreateMeetingInput {
  title: string;
  participants: string[];
  meetingDate: Date;
  transcript: ITranscriptLine[];
}

export interface GetMeetingsFilter {
  participantEmail?: string;
  titleSearch?: string;
}

export interface PaginatedResult<T> {
  results: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class MeetingsService {
  private aiService: AIService;

  constructor() {
    this.aiService = new AIService();
  }

  public async createMeeting(userId: string, input: CreateMeetingInput): Promise<IMeeting> {
    const meeting = new Meeting({
      ...input,
      ownerId: new Types.ObjectId(userId),
    });

    await meeting.save();
    logger.info(`Meeting created successfully: ${meeting._id} by user ${userId}`);
    return meeting;
  }

  public async getMeetings(
    userId: string,
    filters: GetMeetingsFilter,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResult<IMeeting>> {
    const query: any = { ownerId: new Types.ObjectId(userId) };

    if (filters.participantEmail) {
      query.participants = filters.participantEmail.toLowerCase();
    }

    if (filters.titleSearch) {
      query.title = { $regex: filters.titleSearch, $options: 'i' };
    }

    const skip = (page - 1) * limit;
    
    const [results, total] = await Promise.all([
      Meeting.find(query)
        .sort({ meetingDate: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      Meeting.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      results,
      page,
      limit,
      total,
      totalPages,
    };
  }

  public async getMeetingById(userId: string, meetingId: string): Promise<IMeeting> {
    if (!Types.ObjectId.isValid(meetingId)) {
      throw AppError.badRequest('Invalid meeting ID format');
    }

    const meeting = await Meeting.findOne({
      _id: new Types.ObjectId(meetingId),
      ownerId: new Types.ObjectId(userId),
    });

    if (!meeting) {
      throw AppError.notFound('Meeting not found or you do not have permission to view it');
    }

    return meeting;
  }

  public async analyzeMeeting(userId: string, meetingId: string): Promise<IMeetingAnalysis> {
    const meeting = await this.getMeetingById(userId, meetingId);

    // Call Gemini API to extract grounded insights
    const analysis = await this.aiService.analyzeMeeting(meeting);

    // Update the meeting with the new analysis
    meeting.analysis = analysis;
    await meeting.save();

    logger.info(`AI Analysis complete for meeting: ${meetingId}`);

    // Proactively register action items into the ActionItem database
    if (analysis.actionItems && analysis.actionItems.length > 0) {
      for (const item of analysis.actionItems) {
        if (item.assignee) {
          // Check if this action item already exists for the meeting
          const exists = await ActionItem.findOne({
            meetingId: meeting._id,
            title: item.text,
            assignee: item.assignee.toLowerCase(),
          });

          if (!exists) {
            // Default due date: 7 days from meeting date
            const dueDate = new Date(meeting.meetingDate);
            dueDate.setDate(dueDate.getDate() + 7);

            const newActionItem = new ActionItem({
              title: item.text,
              description: `Generated from meeting "${meeting.title}" (Citation at timestamp: ${item.citations.map(c => c.timestamp).join(', ') || 'N/A'})`,
              status: 'PENDING',
              assignee: item.assignee.toLowerCase(),
              dueDate: dueDate,
              meetingId: meeting._id,
              ownerId: new Types.ObjectId(userId),
            });

            await newActionItem.save();
            logger.info(`Auto-created Action Item for meeting ${meetingId}: "${item.text}" assigned to ${item.assignee}`);
          }
        }
      }
    }

    return analysis;
  }
}
