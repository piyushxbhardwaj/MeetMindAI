import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User, IUser } from '../models/user.model';
import { env } from '../config/env';
import { AppError } from '../utils/errors';
import { logger } from '../config/logger';

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    telegramChatId?: string;
  };
}

export class AuthService {
  private generateToken(user: IUser): string {
    return jwt.sign(
      { id: user._id.toString(), email: user.email, name: user.name },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );
  }

  public async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw AppError.conflict('A user with this email address already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email: email.toLowerCase(),
      passwordHash,
    });

    await newUser.save();
    logger.info(`User registered successfully: ${email}`);

    const token = this.generateToken(newUser);

    return {
      token,
      user: {
        id: newUser._id.toString(),
        name: newUser.name,
        email: newUser.email,
        telegramChatId: newUser.telegramChatId,
      },
    };
  }

  public async login(email: string, password: string): Promise<AuthResponse> {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw AppError.unauthorized('Invalid email or password');
    }

    logger.info(`User logged in successfully: ${email}`);
    const token = this.generateToken(user);

    return {
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        telegramChatId: user.telegramChatId,
      },
    };
  }

  public async updateTelegramChatId(userId: string, telegramChatId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found');
    }

    user.telegramChatId = telegramChatId;
    await user.save();
    logger.info(`Updated telegramChatId for user ${userId} to ${telegramChatId}`);
  }
}
