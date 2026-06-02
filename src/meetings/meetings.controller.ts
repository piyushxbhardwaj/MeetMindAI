import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { MeetingsService } from './meetings.service';
import { sendSuccess } from '../utils/response';
import { AppError } from '../utils/errors';

const transcriptLineSchema = z.object({
  timestamp: z.string().min(1, 'Timestamp is required (e.g. 00:10)'),
  speaker: z.string().min(1, 'Speaker is required'),
  text: z.string().min(1, 'Text content is required'),
});

export const createMeetingSchema = z.object({
  title: z.string().min(1, 'Meeting title is required').max(200),
  participants: z.array(z.string().email('Invalid participant email')).min(1, 'At least one participant is required'),
  meetingDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid meeting date format',
  }),
  transcript: z.array(transcriptLineSchema).min(1, 'Transcript must contain at least one line'),
});

export const getMeetingsQuerySchema = z.object({
  page: z.preprocess((val) => (val ? parseInt(val as string, 10) : 1), z.number().int().positive().default(1)),
  limit: z.preprocess((val) => (val ? parseInt(val as string, 10) : 10), z.number().int().positive().default(10)),
  participantEmail: z.string().email('Invalid email filter').optional(),
  titleSearch: z.string().optional(),
});

export class MeetingsController {
  private meetingsService: MeetingsService;

  constructor() {
    this.meetingsService = new MeetingsService();
  }

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const data = await this.meetingsService.createMeeting(req.user.id, {
        title: req.body.title,
        participants: req.body.participants,
        meetingDate: new Date(req.body.meetingDate),
        transcript: req.body.transcript,
      });
      sendSuccess(res, data, 201);
    } catch (error) {
      next(error);
    }
  };

  public list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const query = getMeetingsQuerySchema.parse(req.query);
      const data = await this.meetingsService.getMeetings(
        req.user.id,
        {
          participantEmail: query.participantEmail,
          titleSearch: query.titleSearch,
        },
        query.page,
        query.limit
      );
      sendSuccess(res, data, 200);
    } catch (error) {
      next(error);
    }
  };

  public getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const { id } = req.params;
      const data = await this.meetingsService.getMeetingById(req.user.id, id);
      sendSuccess(res, data, 200);
    } catch (error) {
      next(error);
    }
  };

  public analyze = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('User context is missing');
      }
      const { id } = req.params;
      const data = await this.meetingsService.analyzeMeeting(req.user.id, id);
      sendSuccess(res, data, 200);
    } catch (error) {
      next(error);
    }
  };
}
