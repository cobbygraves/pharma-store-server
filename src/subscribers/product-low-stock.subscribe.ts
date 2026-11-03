import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Shop } from '../shop/schemas/shop.schema';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class ProductLowStockSubscriber {
  constructor(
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

      // Get unique shop IDs and batch fetch shops
      const shopIds = [...new Set(payload.map((item) => item.shopId))];
      const shops = await this.shopModel.find({
        id: { $in: shopIds },
      });

      // Create a map for quick shop lookup
      const shopMap = new Map(shops.map((shop) => [shop.id, shop.name]));

      // Prepare notifications for batch creation
      const notificationsToCreate = payload.map((product) => ({
        id: randomUUID(),
        employerId: product.employerId,
        title: 'Low Stock',
        isRead: false,
        message: `Product "${product.productName}" in shop "${shopMap.get(product.shopId)}" has low stock with only ${product.quantity} unit${product.quantity > 1 ? 's' : ''} remaining. Please restock soon.`,
      }));

      // In-app notifications go to the employer; pushes go to each shop's
      // employees, one per shop naming its low products
      const pushNotificationPromise = Promise.all(
        shopIds.map((shopId) => {
          const names = payload
            .filter((product) => product.shopId === shopId)
            .map((product) => product.productName);
          return this.notificationService.sendPushToShops(
            [shopId],
            'Low Stock Alert',
            `Running low in ${shopMap.get(shopId) ?? 'your shop'}: ${names.join(', ')}.`,
          );
        }),
      );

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
