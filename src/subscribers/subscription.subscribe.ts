import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ExpoToken } from '../notification/schemas/expo-token.schema';
import { sendPushNotification } from '../lib/util';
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

      // Collect tokens for push notifications
      const expiredTokens = expiredEmployers
        .map((employer) => tokenMap.get(employer.id))
        .filter((token) => token !== undefined);

      const dueTokens = dueEmployers
        .map((employer) => tokenMap.get(employer.id))
        .filter((token) => token !== undefined);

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

      // Execute all operations in parallel for better performance
      const pushNotificationPromises: Promise<void>[] = [];
      if (expiredTokens.length > 0) {
        pushNotificationPromises.push(
          sendPushNotification(
            expiredTokens as [string],
            'Subscription',
            'Your subscription has expired, please renew to continue using the platform',
          ),
        );
      }

      if (dueTokens.length > 0) {
        pushNotificationPromises.push(
          sendPushNotification(
            dueTokens as [string],
            'Subscription',
            'Your subscription will expire soon, please renew to continue using the platform',
          ),
        );
      }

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
