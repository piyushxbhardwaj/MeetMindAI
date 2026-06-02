import request from 'supertest';
import app from '../../app';
import { User } from '../../models/user.model';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';

jest.mock('../../models/user.model');
jest.mock('../../config/db', () => ({
  connectDB: jest.fn().mockResolvedValue(undefined),
  closeDB: jest.fn().mockResolvedValue(undefined),
}));

describe('Auth Integration Tests', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should successfully register a new user and return a JWT', async () => {
      // Mock that email is not taken
      (User.findOne as jest.Mock).mockResolvedValue(null);
      
      // Mock saving the user
      const mockSave = jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        telegramChatId: '',
      });
      (User as any).mockImplementation(() => ({
        save: mockSave,
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        telegramChatId: '',
      }));

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'securepassword123',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user.email).toBe('john@example.com');
    });

    it('should reject registration if email already exists', async () => {
      (User.findOne as jest.Mock).mockResolvedValue({ email: 'john@example.com' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'securepassword123',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CONFLICT');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login and return a JWT for correct credentials', async () => {
      const mockCompare = jest.fn().mockResolvedValue(true);
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        telegramChatId: '',
        comparePassword: mockCompare,
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'securepassword123',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user.email).toBe('john@example.com');
    });
  });

  describe('PATCH /api/users/telegram', () => {
    it('should successfully update Telegram Chat ID when authorized', async () => {
      // Create a valid JWT
      const token = jwt.sign(
        { id: '507f1f77bcf86cd799439011', email: 'john@example.com', name: 'John Doe' },
        env.JWT_SECRET
      );

      const mockSave = jest.fn().mockResolvedValue(undefined);
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        telegramChatId: '',
        save: mockSave,
      };

      (User.findById as jest.Mock).mockResolvedValue(mockUser);

      const res = await request(app)
        .patch('/api/users/telegram')
        .set('Authorization', `Bearer ${token}`)
        .send({
          telegramChatId: '123456789',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockUser.telegramChatId).toBe('123456789');
      expect(mockSave).toHaveBeenCalled();
    });

    it('should deny access if authorization token is missing', async () => {
      const res = await request(app)
        .patch('/api/users/telegram')
        .send({
          telegramChatId: '123456789',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
