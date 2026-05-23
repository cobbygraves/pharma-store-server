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
    payload: { id: string; expired: boolean }[],
  ) {
    const expiredTokens: string[] = [];
    const dueTokens: string[] = [];
    try {
      for (const employer of payload) {
        const { id, expired } = employer;
        if (expired) {
          const expoToken = await this.expoTokenModel.findOne({
            employerId: id,
          });

          if (!expoToken) continue;
          expiredTokens.push(expoToken?.token ?? '');
        } else {
          const expoToken = await this.expoTokenModel.findOne({
            employerId: id,
          });

          if (!expoToken) continue;
          dueTokens.push(expoToken?.token ?? '');
        }
      }

      for (const employer of payload) {
        await this.notificationService.create({
          id: randomUUID(),
          employerId: employer.id,
          title: 'Subscription',
          isRead: false,
          message: employer.expired
            ? 'Your subscription has expired, please renew to continue using the platform'
            : 'Your subscription will expire very soon, please renew to continue using the platform',
        });
      }

      await sendPushNotification(
        expiredTokens,
        'Subscription',
        'Your subscription has expired, please renew to continue using the platform',
      );

      await sendPushNotification(
        dueTokens,
        'Subscription',
        'Your subscription will expire very soon, please renew to continue using the platform',
      );
    } catch (err) {
      console.error('Error handling subscription:due event:', err);
    }
  }
}
