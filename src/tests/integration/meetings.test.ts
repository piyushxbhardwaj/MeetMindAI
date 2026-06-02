import request from 'supertest';
import app from '../../app';
import { Meeting } from '../../models/meeting.model';
import { ActionItem } from '../../models/action-item.model';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';

jest.mock('../../models/meeting.model');
jest.mock('../../models/action-item.model');
jest.mock('../../config/db', () => ({
  connectDB: jest.fn().mockResolvedValue(undefined),
  closeDB: jest.fn().mockResolvedValue(undefined),
}));

describe('Meetings Integration Tests', () => {
  let token: string;
  const mockUserId = '507f1f77bcf86cd799439011';
  const mockMeetingId = '507f1f77bcf86cd799439022';

  beforeEach(() => {
    token = jwt.sign(
      { id: mockUserId, email: 'john@example.com', name: 'John Doe' },
      env.JWT_SECRET
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/meetings', () => {
    it('should successfully create a meeting', async () => {
      const mockSave = jest.fn().mockResolvedValue(undefined);
      const meetingInput = {
        title: 'Project Kickoff',
        participants: ['john@example.com', 'alice@example.com'],
        meetingDate: '2026-06-02T10:00:00.000Z',
        transcript: [
          { timestamp: '00:10', speaker: 'John Doe', text: 'We will design the database schemas.' },
        ],
      };

      (Meeting as any).mockImplementation(() => ({
        ...meetingInput,
        save: mockSave,
        _id: mockMeetingId,
        ownerId: mockUserId,
      }));

      const res = await request(app)
        .post('/api/meetings')
        .set('Authorization', `Bearer ${token}`)
        .send(meetingInput);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(mockSave).toHaveBeenCalled();
    });

    it('should fail with validation error for invalid participant email', async () => {
      const invalidInput = {
        title: 'Project Kickoff',
        participants: ['invalid-email'],
        meetingDate: '2026-06-02T10:00:00.000Z',
        transcript: [
          { timestamp: '00:10', speaker: 'John Doe', text: 'Hello' },
        ],
      };

      const res = await request(app)
        .post('/api/meetings')
        .set('Authorization', `Bearer ${token}`)
        .send(invalidInput);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/meetings', () => {
    it('should retrieve a list of meetings', async () => {
      const mockMeetings = [
        { _id: mockMeetingId, title: 'Sprint Planning', meetingDate: new Date() },
      ];

      (Meeting.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(mockMeetings),
            }),
          }),
        }),
      });

      (Meeting.countDocuments as jest.Mock).mockResolvedValue(1);

      const res = await request(app)
        .get('/api/meetings')
        .set('Authorization', `Bearer ${token}`)
        .query({ page: 1, limit: 10 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.results).toHaveLength(1);
      expect(res.body.data.total).toBe(1);
    });
  });

  describe('POST /api/meetings/:id/analyze', () => {
    it('should successfully run mock AI analysis and auto-populate action items', async () => {
      const mockMeeting = {
        _id: mockMeetingId,
        title: 'Weekly Standup',
        meetingDate: new Date(),
        participants: ['john@example.com', 'alice@example.com'],
        transcript: [
          { timestamp: '00:15', speaker: 'John Doe', text: 'I will prepare the presentation slides.' },
        ],
        ownerId: mockUserId,
        save: jest.fn().mockResolvedValue(undefined),
        analysis: undefined,
      };

      (Meeting.findOne as jest.Mock).mockResolvedValue(mockMeeting);
      (ActionItem.findOne as jest.Mock).mockResolvedValue(null);
      
      const mockActionItemSave = jest.fn().mockResolvedValue(undefined);
      (ActionItem as any).mockImplementation(() => ({
        save: mockActionItemSave,
      }));

      const res = await request(app)
        .post(`/api/meetings/${mockMeetingId}/analyze`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.summary).toBeDefined();
      expect(res.body.data.actionItems).toBeDefined();
      expect(res.body.data.actionItems[0].text).toContain('presentation slides');
      expect(mockMeeting.save).toHaveBeenCalled();
      expect(mockActionItemSave).toHaveBeenCalled();
    });
  });
});
