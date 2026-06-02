import cron from 'node-cron';
import { ActionItem } from '../models/action-item.model';
import { User } from '../models/user.model';
import { ReminderHistory } from '../models/reminder-history.model';
import { telegramService } from '../integrations/telegram.service';
import { logger } from '../config/logger';

export class ReminderScheduler {
  private cronJob?: cron.ScheduledTask;

  /**
   * Scans the database for overdue action items, resolves assignee Telegram chat IDs,
   * sends notifications, and logs history.
   */
  public async runReminderCheck(): Promise<{ processed: number; successful: number; failed: number }> {
    logger.info('Starting scheduled overdue action items check...');
    const currentTime = new Date();
    
    try {
      // Find all items that are past due and not completed
      const overdueItems = await ActionItem.find({
        status: { $ne: 'COMPLETED' },
        dueDate: { $lt: currentTime },
      }).exec();

      logger.info(`Detected ${overdueItems.length} overdue action items.`);

      let processed = 0;
      let successful = 0;
      let failed = 0;

      for (const item of overdueItems) {
        processed++;
        // Find assignee user to resolve telegramChatId
        const user = await User.findOne({ email: item.assignee.toLowerCase() }).exec();

        if (!user || !user.telegramChatId) {
          const errorMsg = `No Telegram Chat ID found for assignee: ${item.assignee}`;
          logger.warn(errorMsg);

          // Log failure in history
          await ReminderHistory.create({
            actionItemId: item._id,
            sentTo: item.assignee,
            method: 'TELEGRAM',
            status: 'FAILED',
            errorDetails: errorMsg,
          });
          failed++;
          continue;
        }

        // Format message
        const formattedDate = item.dueDate.toISOString().split('T')[0];
        const msg = `⚠️ *Reminder: Overdue Action Item*\n\n*Task:* ${item.title}\n*Assigned To:* ${user.name} (${item.assignee})\n*Due Date:* ${formattedDate}\n${item.description ? `*Description:* ${item.description}\n` : ''}`;

        // Send Telegram reminder
        const sendResult = await telegramService.sendMessage(user.telegramChatId, msg);

        if (sendResult.success) {
          await ReminderHistory.create({
            actionItemId: item._id,
            sentTo: user.telegramChatId,
            method: 'TELEGRAM',
            status: 'SUCCESS',
          });
          successful++;
        } else {
          await ReminderHistory.create({
            actionItemId: item._id,
            sentTo: user.telegramChatId,
            method: 'TELEGRAM',
            status: 'FAILED',
            errorDetails: sendResult.error || 'Unknown error',
          });
          failed++;
        }
      }

      logger.info(`Overdue check complete. Processed: ${processed}, Successful: ${successful}, Failed: ${failed}`);
      return { processed, successful, failed };
    } catch (error: any) {
      logger.error('Error during scheduled reminder check:', { error });
      return { processed: 0, successful: 0, failed: 0 };
    }
  }

  /**
   * Starts the cron scheduler. Default is every hour.
   * Can be configured via env.
   */
  public start(): void {
    // Run every hour: '0 * * * *'
    // For development, we run it every 5 minutes (or hourly as standard)
    const schedulePattern = '0 * * * *';
    
    logger.info(`Initializing Reminder Scheduler cron job: "${schedulePattern}"`);
    this.cronJob = cron.schedule(schedulePattern, async () => {
      await this.runReminderCheck();
    });
  }

  public stop(): void {
    if (this.cronJob) {
      logger.info('Stopping Reminder Scheduler cron job');
      this.cronJob.stop();
    }
  }
}

export const reminderScheduler = new ReminderScheduler();
