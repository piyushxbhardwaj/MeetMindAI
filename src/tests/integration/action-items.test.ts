import request from 'supertest';
import app from '../../app';
import { ActionItem } from '../../models/action-item.model';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';

jest.mock('../../models/action-item.model');
jest.mock('../../config/db', () => ({
  connectDB: jest.fn().mockResolvedValue(undefined),
  closeDB: jest.fn().mockResolvedValue(undefined),
}));

describe('Action Items Integration Tests', () => {
  let token: string;
  const mockUserId = '507f1f77bcf86cd799439011';
  const mockActionItemId = '507f1f77bcf86cd799439033';

  beforeEach(() => {
    token = jwt.sign(
      { id: mockUserId, email: 'john@example.com', name: 'John Doe' },
      env.JWT_SECRET
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/action-items', () => {
    it('should successfully create an action item manually', async () => {
      const mockSave = jest.fn().mockResolvedValue(undefined);
      const actionItemInput = {
        title: 'Review production logs',
        description: 'Check for potential leaks',
        assignee: 'john@example.com',
        dueDate: '2026-06-10T12:00:00.000Z',
      };

      (ActionItem as any).mockImplementation(() => ({
        ...actionItemInput,
        save: mockSave,
        _id: mockActionItemId,
        ownerId: mockUserId,
      }));

      const res = await request(app)
        .post('/api/action-items')
        .set('Authorization', `Bearer ${token}`)
        .send(actionItemInput);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe('PATCH /api/action-items/:id/status', () => {
    it('should successfully update status to COMPLETED', async () => {
      const mockSave = jest.fn().mockResolvedValue(undefined);
      const mockActionItem = {
        _id: mockActionItemId,
        title: 'Review logs',
        status: 'PENDING',
        save: mockSave,
      };

      (ActionItem.findOne as jest.Mock).mockResolvedValue(mockActionItem);

      const res = await request(app)
        .patch(`/api/action-items/${mockActionItemId}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'COMPLETED' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockActionItem.status).toBe('COMPLETED');
      expect(mockSave).toHaveBeenCalled();
    });

    it('should reject status update with invalid status value', async () => {
      const res = await request(app)
        .patch(`/api/action-items/${mockActionItemId}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'INVALID_STATUS' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/action-items', () => {
    it('should retrieve list of action items for the user', async () => {
      const mockItems = [{ _id: mockActionItemId, title: 'Task 1', assignee: 'john@example.com' }];
      (ActionItem.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockItems),
        }),
      });

      const res = await request(app)
        .get('/api/action-items')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
    });
  });

  describe('GET /api/action-items/overdue', () => {
    it('should retrieve list of overdue action items', async () => {
      const mockOverdue = [{ _id: 'item2', title: 'Task 2', status: 'PENDING', dueDate: new Date(Date.now() - 1000) }];
      (ActionItem.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockOverdue),
        }),
      });

      const res = await request(app)
        .get('/api/action-items/overdue')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('Task 2');
    });
  });
});
