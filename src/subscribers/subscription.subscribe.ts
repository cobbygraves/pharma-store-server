import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ExpoToken } from '../notification/schemas/expo-token.schema';
import { randomUUID } from 'crypto';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class SubscriptionSubscriber {
  constructor(
    @InjectModel(ExpoToken.name) private expoTokenModel: Model<ExpoToken>,
    private readonly notificationService: NotificationService,
  ) {}

  @OnEvent('subscription:due')
  async handleSubscriptionDueEvent(
    payload: { id: string; expired: boolean; daysLeft: number }[],
  ) {
    try {
      if (!payload || payload.length === 0) {
        return;
      }

      // Extract employer IDs from payload
      const employerIds = payload.map((item) => item.id);

      // Batch fetch expo tokens for all employers (more efficient than N queries)
      const expoTokens = await this.expoTokenModel.find({
        employerId: { $in: employerIds },
      });

      // Create a map for quick lookup
      const tokenMap = new Map(
        expoTokens.map((token) => [token.employerId, token.token]),
      );

      // Separate employers by status
      const expiredEmployers = payload.filter((item) => item.expired);
      const dueEmployers = payload.filter((item) => !item.expired);

      // Prepare notifications for batch creation
      const notificationsToCreate = payload
        .filter((employer) => tokenMap.has(employer.id))
        .map((employer) => ({
          id: randomUUID(),
          employerId: employer.id,
          title: 'Subscription',
          isRead: false,
          message: employer.expired
            ? 'Your subscription has expired, please renew to continue using the platform'
            : `Your subscription will expire in ${employer.daysLeft} day${employer.daysLeft > 1 ? 's' : ''}, please renew to continue using the platform`,
        }));

      // Notices about the plan itself also reach employers whose premium
      // plan has just run out
      const pushNotificationPromises = [
        this.notificationService.sendPush(
          expiredEmployers.map((employer) => employer.id),
          'Subscription',
          'Your subscription has expired, please renew to continue using the platform',
          { includeExpired: true },
        ),
        this.notificationService.sendPush(
          dueEmployers.map((employer) => employer.id),
          'Subscription',
          'Your subscription will expire soon, please renew to continue using the platform',
        ),
      ];

      // Execute all async operations in parallel
      const notificationPromise =
        notificationsToCreate.length > 0
          ? Promise.all(
              notificationsToCreate.map((notification) =>
                this.notificationService.create(notification),
              ),
            )
          : Promise.resolve();

      await Promise.all([...pushNotificationPromises, notificationPromise]);

      console.log(
        `Processed ${payload.length} subscriptions: ${expiredEmployers.length} expired, ${dueEmployers.length} due soon`,
      );
    } catch (err) {
      console.error('Error handling subscription:due event:', err);
    }
  }
}
