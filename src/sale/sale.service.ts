import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Product } from '../product/schemas/product.schema';
import { Shop } from '../shop/schemas/shop.schema';
import { ShopDevice } from '../shop/schemas/shop-device.schema';
import { Employee } from '../employee/schemas/employee.schema';
import {
  SALES_MANAGER,
  Transaction,
  TransactionType,
} from '../transaction/schemas/transaction.schema';
import {
  allocateAvailable,
  allocateFefo,
  BatchAllocation,
  sellableQuantity,
} from '../product/fefo';
import { ReceiptService } from '../receipt/receipt.service';
import { SaleFlag } from '../receipt/schemas/receipt.schema';
import { NotificationService } from '../notification/notification.service';
import { CreateSaleDto, OfflineSaleDto, SyncSalesDto } from './dto/sale.dto';

const MAX_ATTEMPTS = 5;

// How far ahead of the server a device clock may be before a sale is flagged
const CLOCK_TOLERANCE_MS = 5 * 60 * 1000;

export interface SyncResult {
  clientSaleId: string;
  status: 'CREATED' | 'DUPLICATE' | 'ERROR';
  receiptId?: string;
  receiptCode?: string;
  flags?: SaleFlag[];
  error?: string;
}

// The server's local calendar day, which is the day the nightly job closes
const dayOf = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

const isDuplicateSale = (error: unknown) =>
  (error as { code?: number; keyPattern?: Record<string, unknown> })?.code ===
    11000 &&
  !!(error as { keyPattern?: Record<string, unknown> }).keyPattern
    ?.clientSaleId;

@Injectable()
export class SaleService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(ShopDevice.name) private deviceModel: Model<ShopDevice>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    private receiptService: ReceiptService,
    private notificationService: NotificationService,
    private eventEmitter: EventEmitter2,
  ) {}

  /**
   * Completes a sale in one request: takes the stock from the closest-expiry
   * batches, issues the receipt and adds the amount to the shop's running
   * total. Expired stock is never sold. If anything fails after stock was
   * taken, the stock is put back.
   */
  async createSale(dto: CreateSaleDto, employeeId: string, shopId: string) {
    const shop = await this.shopModel.findOne({ id: shopId });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    // A retry of a sale that already went through
    if (dto.clientSaleId) {
      const existing = await this.receiptService.findByClientSaleId(
        shopId,
        dto.clientSaleId,
      );
      if (existing) return this.completedSale(existing, shop.currentSales);
    }

    const taken = new Map<string, BatchAllocation[]>();
    try {
      for (const [productId, quantity] of this.wantedStock(dto.items)) {
        taken.set(productId, await this.takeStock(productId, shopId, quantity));
      }

      const receipt = await this.receiptService.createReceipt(
        { products: this.receiptLines(dto.items, taken) },
        employeeId,
        shopId,
        { clientSaleId: dto.clientSaleId },
      );

      const updatedShop = await this.addToCurrentSales(
        shopId,
        this.saleTotal(dto.items),
      );

      await this.removeEmptyBatches([...taken.keys()]);

      return this.completedSale(
        receipt,
        updatedShop?.currentSales ?? shop.currentSales,
      );
    } catch (error) {
      await this.returnStock(taken);

      // The same sale arrived twice at once and the other request won
      if (dto.clientSaleId && isDuplicateSale(error)) {
        const existing = await this.receiptService.findByClientSaleId(
          shopId,
          dto.clientSaleId,
        );
        if (existing) return this.completedSale(existing, shop.currentSales);
      }
      throw error;
    }
  }

  /**
   * Records sales a device made while it could not reach the server.
   * They already happened at the counter, so none is refused: anything that
   * does not add up (missing or expired stock, the wrong device, ...) is
   * flagged on the receipt and the employer is notified. Each sale is
   * recorded once however often it is sent, and the device removes the
   * CREATED and DUPLICATE ones from its queue.
   *
   * The device must sync before renewing its offline permission, or sales
   * made after the permission ran out cannot be told apart.
   */
  async syncOfflineSales(dto: SyncSalesDto, userId: string, shopId: string) {
    const shop = await this.shopModel.findOne({ id: shopId });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    const device = (await this.deviceModel
      .findOne({ shopId, deviceId: dto.deviceId })
      .lean()) ?? { deviceId: dto.deviceId, offlineUntil: null };

    const sales = [...dto.sales].sort(
      (a, b) => new Date(a.soldAt).getTime() - new Date(b.soldAt).getTime(),
    );

    const results: SyncResult[] = [];
    const touchedProducts = new Set<string>();
    let currentTotal = 0;
    // Sales from a day already closed by the nightly job, by day
    const lateDays = new Map<string, { total: number; lastSoldAt: Date }>();

    for (const sale of sales) {
      try {
        const existing = await this.receiptService.findByClientSaleId(
          shopId,
          sale.clientSaleId,
        );
        if (existing) {
          results.push(this.syncResult(sale, 'DUPLICATE', existing));
          continue;
        }

        const { receipt, soldAt } = await this.recordOfflineSale(
          sale,
          device,
          shop,
          userId,
          touchedProducts,
        );
        if (!receipt) {
          // Recorded by a sync running at the same time
          results.push(this.syncResult(sale, 'DUPLICATE'));
          continue;
        }

        const total = this.saleTotal(sale.items);
        if (shop.lastSalesResetAt && soldAt < shop.lastSalesResetAt) {
          const day = dayOf(soldAt);
          const booked = lateDays.get(day) ?? { total: 0, lastSoldAt: soldAt };
          booked.total += total;
          booked.lastSoldAt = soldAt;
          lateDays.set(day, booked);
        } else {
          currentTotal += total;
        }

        results.push(this.syncResult(sale, 'CREATED', receipt));
      } catch (error) {
        console.error(`Could not sync sale ${sale.clientSaleId}:`, error);
        results.push({
          clientSaleId: sale.clientSaleId,
          status: 'ERROR',
          error: (error as Error).message ?? 'Could not record the sale',
        });
      }
    }

    // Devices could sell while sales were closed (overnight, or before
    // anyone opened the day), so syncing today's sales opens the day
    const updatedShop =
      currentTotal > 0
        ? await this.addToCurrentSales(shopId, currentTotal, { open: true })
        : null;

    await this.bookLateSales(shop, lateDays);
    await this.removeEmptyBatches([...touchedProducts]);
    await this.notifyFlaggedSales(shop, results);

    return {
      message: 'Offline sales synced',
      data: {
        results,
        currentSales: updatedShop?.currentSales ?? shop.currentSales,
      },
    };
  }

  /**
   * Takes the stock and issues the receipt for one offline sale. Returns no
   * receipt if another request recorded the same sale first.
   */
  private async recordOfflineSale(
    sale: OfflineSaleDto,
    device: { deviceId: string; offlineUntil?: Date | null },
    shop: Shop,
    userId: string,
    touchedProducts: Set<string>,
  ) {
    const now = new Date();
    const flags: SaleFlag[] = [];

    let soldAt = new Date(sale.soldAt);
    if (soldAt.getTime() > now.getTime() + CLOCK_TOLERANCE_MS) {
      flags.push({ type: 'CLOCK_SUSPECT' });
      soldAt = now;
    }

    if (!device.offlineUntil) {
      flags.push({ type: 'NO_OFFLINE_PERMISSION' });
    } else if (soldAt > new Date(device.offlineUntil)) {
      flags.push({ type: 'LEASE_EXPIRED' });
    }

    if (shop.hasPaymentAuthorization) {
      flags.push({ type: 'PAYMENT_AUTHORIZATION_SKIPPED' });
    }

    // The sale stays with whoever made it; an unknown employee falls back to
    // the one syncing, so the receipt still has an owner
    let employeeId = sale.employeeId;
    const employee = await this.employeeModel.findOne({
      id: sale.employeeId,
      shopId: shop.id,
    });
    if (!employee) {
      flags.push({ type: 'EMPLOYEE_ISSUE' });
      employeeId = userId;
    } else if (!employee.isActive) {
      flags.push({ type: 'EMPLOYEE_ISSUE' });
    }

    const taken = new Map<string, BatchAllocation[]>();
    try {
      for (const [productId, quantity] of this.wantedStock(sale.items)) {
        const result = await this.takeAvailableStock(
          productId,
          shop.id,
          quantity,
          soldAt,
        );
        if (!result) {
          flags.push({ type: 'PRODUCT_NOT_FOUND', productId, quantity });
          continue;
        }

        taken.set(productId, result.allocations);
        touchedProducts.add(productId);
        const product = { productId, productName: result.productName };
        if (result.expired > 0) {
          flags.push({
            type: 'EXPIRED_STOCK',
            ...product,
            quantity: result.expired,
          });
        }
        if (result.shortfall > 0) {
          flags.push({
            type: 'STOCK_SHORTFALL',
            ...product,
            quantity: result.shortfall,
          });
        }
      }

      const receipt = await this.receiptService.createReceipt(
        { products: this.receiptLines(sale.items, taken) },
        employeeId,
        shop.id,
        {
          offline: {
            clientSaleId: sale.clientSaleId,
            code: sale.receiptCode,
            soldAt,
            deviceId: device.deviceId,
            flags,
          },
        },
      );

      return { receipt, soldAt };
    } catch (error) {
      await this.returnStock(taken);
      if (isDuplicateSale(error)) return { receipt: null, soldAt };
      throw error;
    }
  }

  // The same product on several lines is taken from stock in one go
  private wantedStock(items: CreateSaleDto['items']) {
    const wanted = new Map<string, number>();
    for (const item of items) {
      if (!item.productId) continue;
      wanted.set(
        item.productId,
        (wanted.get(item.productId) ?? 0) + item.quantity,
      );
    }
    return wanted;
  }

  private saleTotal(items: CreateSaleDto['items']) {
    return items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  }

  private completedSale(
    receipt: Awaited<ReturnType<ReceiptService['createReceipt']>>,
    currentSales: string,
  ) {
    return {
      message: 'Sale completed successfully',
      data: {
        receipt,
        currentSales,
        totalSales: receipt.products.reduce(
          (sum, line) => sum + line.quantity * line.price,
          0,
        ),
      },
    };
  }

  private syncResult(
    sale: OfflineSaleDto,
    status: SyncResult['status'],
    receipt?: Awaited<ReturnType<ReceiptService['createReceipt']>>,
  ): SyncResult {
    return {
      clientSaleId: sale.clientSaleId,
      status,
      receiptId: receipt?.id,
      receiptCode: receipt?.code,
      flags: receipt?.flags ?? [],
    };
  }

  private addToCurrentSales(
    shopId: string,
    amount: number,
    { open = false } = {},
  ) {
    return this.shopModel.findOneAndUpdate(
      { id: shopId },
      // Added on the server in one step so simultaneous sales cannot
      // overwrite each other's total (currentSales is stored as a string)
      [
        {
          $set: {
            currentSales: {
              $toString: {
                $add: [{ $toDouble: '$currentSales' }, amount],
              },
            },
            ...(open && { isSalesOpen: true }),
          },
        },
      ],
      { returnDocument: 'after', updatePipeline: true },
    );
  }

  /**
   * Offline sales from a day the nightly job already closed: that day's
   * total became a transaction, so these are booked as one more income
   * transaction dated on their own day.
   */
  private async bookLateSales(
    shop: Shop,
    lateDays: Map<string, { total: number; lastSoldAt: Date }>,
  ) {
    for (const [day, { total, lastSoldAt }] of lateDays) {
      if (total <= 0) continue;
      try {
        await new this.transactionModel({
          id: randomUUID(),
          type: TransactionType.INCOME,
          amount: total,
          shopId: shop.id,
          employeeId: SALES_MANAGER.id,
          employee: { username: SALES_MANAGER.username },
          shop: { name: shop.name },
          employerId: shop.employerId,
          description: `Offline sales for ${day}`,
          createdAt: lastSoldAt,
          updatedAt: new Date(),
        }).save({ timestamps: false });

        this.eventEmitter.emit('transaction.created', {
          employerId: shop.employerId,
        });
      } catch (error) {
        console.error(`Could not book offline sales for ${day}:`, error);
      }
    }
  }

  private async notifyFlaggedSales(shop: Shop, results: SyncResult[]) {
    const flagged = results.filter(
      (r) => r.status === 'CREATED' && r.flags && r.flags.length > 0,
    );
    if (flagged.length === 0) return;

    const count = flagged.length;
    const title = 'Offline sales to check';
    const message = `${count} offline sale${count > 1 ? 's' : ''} from ${shop.name} need${count > 1 ? '' : 's'} checking (${flagged.map((r) => r.receiptCode).join(', ')}). Open the shop's receipts and filter by flagged sales for details.`;

    try {
      await this.notificationService.create({
        employerId: shop.employerId,
        title,
        message,
      });
      await this.notificationService.sendPush(
        [shop.employerId],
        title,
        message,
      );
    } catch (error) {
      console.error('Could not notify about flagged offline sales:', error);
    }
  }

  /**
   * Deducts `quantity` from a product's batches, closest expiry first. The
   * update only applies if each chosen batch still holds enough stock, so a
   * sale running at the same moment makes this one re-read and retry rather
   * than overselling.
   */
  private async takeStock(
    productId: string,
    shopId: string,
    quantity: number,
  ): Promise<BatchAllocation[]> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const product = await this.productModel.findOne({
        id: productId,
        shopId,
      });
      if (!product) {
        throw new NotFoundException('Product not found');
      }

      const now = new Date();
      const batches =
        product.toObject<Pick<Product, 'batches'>>().batches ?? [];
      const allocations = allocateFefo(batches, quantity, now);
      if (!allocations) {
        const available = sellableQuantity(batches, now);
        throw new BadRequestException(
          available === 0
            ? `${product.name} has no unexpired stock to sell`
            : `Only ${available} unexpired ${product.name} left in stock`,
        );
      }

      if (await this.deductAllocations(productId, allocations)) {
        return allocations;
      }
    }

    throw new ConflictException(
      'Stock changed while completing the sale, please try again',
    );
  }

  /**
   * Like takeStock, for an offline sale that cannot be refused: takes what
   * the stock record holds (expired stock last) and reports what was
   * expired or missing. Returns null if the product no longer exists.
   */
  private async takeAvailableStock(
    productId: string,
    shopId: string,
    quantity: number,
    soldAt: Date,
  ) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const product = await this.productModel.findOne({
        id: productId,
        shopId,
      });
      if (!product) return null;

      const batches =
        product.toObject<Pick<Product, 'batches'>>().batches ?? [];
      const result = allocateAvailable(batches, quantity, soldAt);

      if (
        result.allocations.length === 0 ||
        (await this.deductAllocations(productId, result.allocations))
      ) {
        return { ...result, productName: product.name };
      }
    }

    throw new ConflictException(
      'Stock changed while syncing the sale, please try again',
    );
  }

  /**
   * Applies the allocations only if every batch still holds enough, so a
   * sale running at the same moment cannot take the same units. Returns
   * false when that happened and the caller should re-read and retry.
   */
  private async deductAllocations(
    productId: string,
    allocations: BatchAllocation[],
  ) {
    const quantity = allocations.reduce((sum, a) => sum + a.quantity, 0);
    const result = await this.productModel.updateOne(
      {
        id: productId,
        $and: allocations.map((a) => ({
          batches: {
            $elemMatch: {
              batchId: a.batchId,
              quantity: { $gte: a.quantity },
            },
          },
        })),
      },
      {
        $inc: {
          quantity: -quantity,
          __v: 1,
          ...Object.fromEntries(
            allocations.map((a, i) => [
              `batches.$[b${i}].quantity`,
              -a.quantity,
            ]),
          ),
        },
      },
      {
        arrayFilters: allocations.map((a, i) => ({
          [`b${i}.batchId`]: a.batchId,
        })),
      },
    );

    return result.modifiedCount === 1;
  }

  /** Puts stock back after a sale that failed part-way. */
  private async returnStock(taken: Map<string, BatchAllocation[]>) {
    for (const [productId, allocations] of taken) {
      if (allocations.length === 0) continue;
      const quantity = allocations.reduce((sum, a) => sum + a.quantity, 0);
      try {
        await this.productModel.updateOne(
          { id: productId },
          {
            $inc: {
              quantity,
              __v: 1,
              ...Object.fromEntries(
                allocations.map((a, i) => [
                  `batches.$[b${i}].quantity`,
                  a.quantity,
                ]),
              ),
            },
          },
          {
            arrayFilters: allocations.map((a, i) => ({
              [`b${i}.batchId`]: a.batchId,
            })),
          },
        );
      } catch (error) {
        console.error(
          `Could not return stock for product ${productId}:`,
          error,
        );
      }
    }
  }

  // Sold-out batches are only kept until the sale is final, so a failed sale
  // can still return stock to them
  private async removeEmptyBatches(productIds: string[]) {
    if (productIds.length === 0) return;
    try {
      await this.productModel.updateMany(
        { id: { $in: productIds } },
        { $pull: { batches: { quantity: { $lte: 0 } } }, $inc: { __v: 1 } },
      );
    } catch (error) {
      console.error('Could not remove sold-out batches:', error);
    }
  }

  /**
   * Receipt lines with the batches each line was sold from, for tracing a
   * batch (e.g. a recall) back to the sales it went into.
   */
  private receiptLines(
    items: CreateSaleDto['items'],
    taken: Map<string, BatchAllocation[]>,
  ) {
    // Copies, so lines of the same product share out its allocations in order
    const remaining = new Map(
      [...taken].map(([id, allocations]) => [
        id,
        allocations.map((a) => ({ ...a })),
      ]),
    );

    return items.map((item) => {
      if (!item.productId) {
        return { name: item.name, quantity: item.quantity, price: item.price };
      }

      const pool = remaining.get(item.productId) ?? [];
      const batches: BatchAllocation[] = [];
      let needed = item.quantity;
      for (const allocation of pool) {
        if (needed === 0) break;
        const used = Math.min(allocation.quantity, needed);
        if (used === 0) continue;
        batches.push({ ...allocation, quantity: used });
        allocation.quantity -= used;
        needed -= used;
      }

      return {
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        batches,
      };
    });
  }
}
