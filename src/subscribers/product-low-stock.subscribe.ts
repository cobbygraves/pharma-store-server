import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { ExpoToken } from '../notification/schemas/expo-token.schema';
import { Shop } from '../shop/schemas/shop.schema';
import { NotificationService } from '../notification/notification.service';
import { sendPushNotification } from '../lib/util';

@Injectable()
export class ProductLowStockSubscriber {
  constructor(
    @InjectModel(ExpoToken.name) private expoTokenModel: Model<ExpoToken>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    private readonly notificationService: NotificationService,
  ) {}

  @OnEvent('product:low-stock')
  async handleLowStockEvent(
    payload: {
      productId: string;
      productName: string;
      quantity: number;
      shopId: string;
      employerId: string;
    }[],
  ) {
    try {
      if (!payload || payload.length === 0) {
        return;
      }

      // Get unique employer IDs
      const employerIds = [...new Set(payload.map((item) => item.employerId))];

      // Batch fetch expo tokens for all employers
      const expoTokens = await this.expoTokenModel.find({
        employerId: { $in: employerIds },
      });

      // Create a map for quick lookup
      const tokenMap = new Map(
        expoTokens.map((token) => [token.employerId, token.token]),
      );

      // Collect unique tokens - one per employer (to send only one notification per employer)
      const uniqueTokens: string[] = [];
      const processedEmployers = new Set<string>();

      for (const employer of employerIds) {
        if (!processedEmployers.has(employer)) {
          const token = tokenMap.get(employer);
          if (token) {
            uniqueTokens.push(token);
            processedEmployers.add(employer);
          }
        }
      }

      // Get unique shop IDs and batch fetch shops
      const shopIds = [...new Set(payload.map((item) => item.shopId))];
      const shops = await this.shopModel.find({
        id: { $in: shopIds },
      });

      // Create a map for quick shop lookup
      const shopMap = new Map(shops.map((shop) => [shop.id, shop.name]));

      // Prepare notifications for batch creation
      const notificationsToCreate = payload
        .filter((product) => tokenMap.has(product.employerId))
        .map((product) => ({
          id: randomUUID(),
          employerId: product.employerId,
          title: 'Low Stock',
          isRead: false,
          message: `Product "${product.productName}" in shop "${shopMap.get(product.shopId)}" has low stock with only ${product.quantity} unit${product.quantity > 1 ? 's' : ''} remaining. Please restock soon.`,
        }));

      // Execute all async operations in parallel
      const pushNotificationPromise =
        uniqueTokens.length > 0
          ? sendPushNotification(
              uniqueTokens as [string],
              'Low Stock Alert',
              'You have products with low stock. Please check your dashboard alerts for product specific details.',
            )
          : Promise.resolve();

      const notificationPromise =
        notificationsToCreate.length > 0
          ? Promise.all(
              notificationsToCreate.map((notification) =>
                this.notificationService.create(notification),
              ),
            )
          : Promise.resolve();

      await Promise.all([pushNotificationPromise, notificationPromise]);

      console.log(
        `Processed ${payload.length} low stock products for ${employerIds.length} employers`,
      );
    } catch (err) {
      console.error('Error handling product:low-stock event:', err);
    }
  }
}
