import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Cron } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ExpiryAlertTier,
  Product,
  ProductBatch,
} from './schemas/product.schema';
import { Shop } from '../shop/schemas/shop.schema';
import {
  Transaction,
  TransactionType,
} from '../transaction/schemas/transaction.schema';
import { daysUntil, dueExpiryAlert } from './expiry';

const ALERT_WINDOW_DAYS = 90;

export interface ExpiryAlert {
  productId: string;
  productName: string;
  batchId: string;
  batchNo?: string;
  expiryDate: Date;
  daysLeft: number;
  quantity: number;
  tier: ExpiryAlertTier;
  shopId: string;
  employerId: string;
}

@Injectable()
export class ProductExpiryService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(Transaction.name)
    private transactionModel: Model<Transaction>,
    private eventEmitter: EventEmitter2,
  ) {}

  /**
   * Daily at 07:00: finds batches that have reached 90, 30 or 7 days before
   * expiry, or have expired, and alerts each batch once per stage. The stage
   * is saved on the batch (lastExpiryAlert) so the next run does not repeat it.
   */
  @Cron('0 0 7 * * *')
  async checkExpiringBatches() {
    try {
      const now = new Date();
      const windowEnd = new Date(
        now.getTime() + ALERT_WINDOW_DAYS * 24 * 60 * 60 * 1000,
      );

      const products = await this.productModel.find({
        batches: {
          $elemMatch: {
            quantity: { $gt: 0 },
            expiryDate: { $ne: null, $lte: windowEnd },
          },
        },
      });
      if (products.length === 0) return;

      const shops = await this.shopModel.find({
        id: { $in: [...new Set(products.map((p) => p.shopId))] },
      });
      const employerByShop = new Map(shops.map((s) => [s.id, s.employerId]));

      const alerts: ExpiryAlert[] = [];
      for (const product of products) {
        const employerId = employerByShop.get(product.shopId);
        if (!employerId) continue;

        const batches: ProductBatch[] =
          product.toObject<Pick<Product, 'batches'>>().batches ?? [];
        for (const batch of batches) {
          if (batch.quantity <= 0 || !batch.expiryDate) continue;
          const tier = dueExpiryAlert(
            batch.expiryDate,
            batch.lastExpiryAlert,
            now,
          );
          if (!tier) continue;

          alerts.push({
            productId: product.id,
            productName: product.name,
            batchId: batch.batchId,
            batchNo: batch.batchNo,
            expiryDate: batch.expiryDate,
            daysLeft: daysUntil(batch.expiryDate, now),
            quantity: batch.quantity,
            tier,
            shopId: product.shopId,
            employerId,
          });
        }
      }

      if (alerts.length === 0) return;

      await this.productModel.bulkWrite(
        alerts.map((alert) => ({
          updateOne: {
            filter: { id: alert.productId },
            update: { $set: { 'batches.$[b].lastExpiryAlert': alert.tier } },
            arrayFilters: [{ 'b.batchId': alert.batchId }],
          },
        })),
      );

      this.eventEmitter.emit('product:expiry', alerts);
      console.log(`Raised ${alerts.length} batch expiry alerts`);
    } catch (error) {
      console.error('Error in checkExpiringBatches cron job:', error);
    }
  }

  /**
   * Removes an expired batch from stock and records its cost as an expense.
   * Only expired batches can be written off, so this cannot be used to take
   * good stock off the books.
   */
  async writeOffBatch(
    id: string,
    batchId: string,
    user: { id: string; username?: string },
  ) {
    const product = await this.productModel.findOne({ id });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const batch = (
      product.toObject<Pick<Product, 'batches'>>().batches ?? []
    ).find((b) => b.batchId === batchId);
    if (!batch || batch.quantity <= 0) {
      throw new NotFoundException('Batch not found');
    }
    if (!batch.expiryDate || new Date(batch.expiryDate) > new Date()) {
      throw new BadRequestException('Only expired batches can be written off');
    }

    // Only applies if the batch still holds what we read, so a sale or edit
    // in between is not lost
    const result = await this.productModel.updateOne(
      {
        id,
        batches: { $elemMatch: { batchId, quantity: batch.quantity } },
      },
      {
        $pull: { batches: { batchId } },
        $inc: { quantity: -batch.quantity, __v: 1 },
      },
    );
    if (result.modifiedCount !== 1) {
      throw new ConflictException(
        'This batch changed while writing it off. Reload and try again.',
      );
    }

    const shop = await this.shopModel.findOne({ id: product.shopId });
    const loss = batch.quantity * (batch.costPrice ?? 0);
    if (shop) {
      await this.transactionModel.create({
        id: randomUUID(),
        type: TransactionType.EXPENSE,
        amount: loss,
        description: `Expired stock written off: ${product.name}${
          batch.batchNo ? ` (batch ${batch.batchNo})` : ''
        }, ${batch.quantity} unit${batch.quantity === 1 ? '' : 's'}`,
        shopId: shop.id,
        shop: { name: shop.name },
        employerId: shop.employerId,
        employeeId: user.id,
        employee: { username: user.username ?? '' },
      });
      this.eventEmitter.emit('transaction.created', {
        employerId: shop.employerId,
      });
    }

    const updated = await this.productModel.findOne({ id });
    return {
      message: 'Batch written off successfully',
      data: updated,
    };
  }
}
