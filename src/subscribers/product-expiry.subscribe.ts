import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { ExpoToken } from '../notification/schemas/expo-token.schema';
import { Shop } from '../shop/schemas/shop.schema';
import { NotificationService } from '../notification/notification.service';
import { sendPushNotification } from '../lib/util';
import type { ExpiryAlert } from '../product/product-expiry.service';

// Keeps a notification readable when many batches fall due on the same day
const MAX_LINES = 10;

const formatDate = (date: Date) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const describe = (alert: ExpiryAlert) => {
  const units = `${alert.quantity} unit${alert.quantity === 1 ? '' : 's'}`;
  const batch = alert.batchNo ? `batch ${alert.batchNo}, ` : '';
  const when =
    alert.tier === 'EXPIRED'
      ? `expired ${formatDate(alert.expiryDate)}`
      : `expires in ${alert.daysLeft} day${alert.daysLeft === 1 ? '' : 's'} (${formatDate(alert.expiryDate)})`;
  return `• ${alert.productName} (${batch}${units}) ${when}`;
};

@Injectable()
export class ProductExpirySubscriber {
  constructor(
    @InjectModel(ExpoToken.name) private expoTokenModel: Model<ExpoToken>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * One in-app notification per shop listing its due batches, most urgent
   * first, and one push per employer. In-app notifications are created even
   * when the employer has no push token, so no alert is lost.
   */
  @OnEvent('product:expiry')
  async handleExpiryEvent(payload: ExpiryAlert[]) {
    try {
      if (!payload || payload.length === 0) return;

      const shops = await this.shopModel.find({
        id: { $in: [...new Set(payload.map((a) => a.shopId))] },
      });
      const shopNames = new Map(shops.map((s) => [s.id, s.name]));

      const byShop = new Map<string, ExpiryAlert[]>();
      for (const alert of payload) {
        byShop.set(alert.shopId, [...(byShop.get(alert.shopId) ?? []), alert]);
      }

      const notifications = [...byShop].map(([shopId, alerts]) => {
        const sorted = [...alerts].sort((a, b) => a.daysLeft - b.daysLeft);
        const expired = alerts.filter((a) => a.tier === 'EXPIRED').length;
        const soon = alerts.length - expired;

        const summary = [
          expired > 0 &&
            `${expired} batch${expired === 1 ? ' has' : 'es have'} expired`,
          soon > 0 &&
            `${soon} batch${soon === 1 ? ' is' : 'es are'} expiring soon`,
        ]
          .filter(Boolean)
          .join(' and ');

        const lines = sorted.slice(0, MAX_LINES).map(describe);
        if (sorted.length > MAX_LINES) {
          lines.push(`…and ${sorted.length - MAX_LINES} more`);
        }

        return {
          id: randomUUID(),
          employerId: alerts[0].employerId,
          title: expired > 0 ? 'Expired Stock' : 'Expiring Stock',
          isRead: false,
          message: `In shop "${shopNames.get(shopId) ?? 'Unknown'}", ${summary}:\n${lines.join('\n')}${
            expired > 0
              ? '\nExpired stock can no longer be sold. Write it off from the Stock screen.'
              : ''
          }`,
        };
      });

      const employerIds = [...new Set(payload.map((a) => a.employerId))];
      const tokens = (
        await this.expoTokenModel.find({ employerId: { $in: employerIds } })
      ).map((t) => t.token);

      const anyExpired = payload.some((a) => a.tier === 'EXPIRED');
      await Promise.all([
        ...notifications.map((n) => this.notificationService.create(n)),
        tokens.length > 0
          ? sendPushNotification(
              tokens as [string],
              anyExpired ? 'Expired Stock Alert' : 'Expiring Stock Alert',
              'Some of your stock is expiring or has expired. Check your notifications for the batches.',
            )
          : Promise.resolve(),
      ]);

      console.log(
        `Sent expiry alerts for ${payload.length} batches across ${byShop.size} shop${byShop.size === 1 ? '' : 's'}`,
      );
    } catch (err) {
      console.error('Error handling product:expiry event:', err);
    }
  }
}
