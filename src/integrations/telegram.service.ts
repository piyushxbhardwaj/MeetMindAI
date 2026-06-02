import { env } from '../config/env';
import { logger } from '../config/logger';

export class TelegramService {
  private botToken?: string;

  constructor() {
    if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_BOT_TOKEN !== 'mock_telegram_token_for_testing') {
      this.botToken = env.TELEGRAM_BOT_TOKEN;
    }
  }

  public async sendMessage(chatId: string, message: string): Promise<{ success: boolean; error?: string }> {
    logger.info(`Sending Telegram message to chat ID: ${chatId}`);

    if (!this.botToken) {
      logger.warn(`[MOCK TELEGRAM] Token is not configured. Outputting message to console log:\n---\nTo: ${chatId}\nMessage: ${message}\n---`);
      return { success: true };
    }

    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'Markdown',
        }),
      });

      const data = await response.json() as any;

      if (!response.ok || !data.ok) {
        const errorMsg = data.description || `Telegram HTTP error ${response.status}`;
        logger.error(`Telegram API request failed: ${errorMsg}`, { responseData: data });
        return { success: false, error: errorMsg };
      }

      logger.info(`Telegram message dispatched successfully to chat ID: ${chatId}`);
      return { success: true };
    } catch (error: any) {
      logger.error('Failed to dispatch Telegram message:', { error });
      return { success: false, error: error.message || 'Network error' };
    }
  }
}
export const telegramService = new TelegramService();
