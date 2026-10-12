import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../product/schemas/product.schema';
import { Shop } from '../shop/schemas/shop.schema';
import {
  allocateFefo,
  BatchAllocation,
  sellableQuantity,
} from '../product/fefo';
import { ReceiptService } from '../receipt/receipt.service';
import { CreateSaleDto } from './dto/sale.dto';

const MAX_ATTEMPTS = 5;

@Injectable()
export class SaleService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    private receiptService: ReceiptService,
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

    // The same product on several lines is taken from stock in one go
    const wanted = new Map<string, number>();
    for (const item of dto.items) {
      if (!item.productId) continue;
      wanted.set(
        item.productId,
        (wanted.get(item.productId) ?? 0) + item.quantity,
      );
    }

    const taken = new Map<string, BatchAllocation[]>();
    try {
      for (const [productId, quantity] of wanted) {
        taken.set(productId, await this.takeStock(productId, shopId, quantity));
      }

      const receipt = await this.receiptService.createReceipt(
        { products: this.receiptLines(dto, taken) },
        employeeId,
        shopId,
      );

      const total = dto.items.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0,
      );
      const updatedShop = await this.shopModel.findOneAndUpdate(
        { id: shopId },
        // Added on the server in one step so simultaneous sales cannot
        // overwrite each other's total (currentSales is stored as a string)
        [
          {
            $set: {
              currentSales: {
                $toString: {
                  $add: [{ $toDouble: '$currentSales' }, total],
                },
              },
            },
          },
        ],
        { returnDocument: 'after', updatePipeline: true },
      );

      await this.removeEmptyBatches([...taken.keys()]);

      return {
        message: 'Sale completed successfully',
        data: {
          receipt,
          currentSales: updatedShop?.currentSales ?? shop.currentSales,
          totalSales: total,
        },
      };
    } catch (error) {
      await this.returnStock(taken);
      throw error;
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

      if (result.modifiedCount === 1) return allocations;
    }

    throw new ConflictException(
      'Stock changed while completing the sale, please try again',
    );
  }

  /** Puts stock back after a sale that failed part-way. */
  private async returnStock(taken: Map<string, BatchAllocation[]>) {
    for (const [productId, allocations] of taken) {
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
    dto: CreateSaleDto,
    taken: Map<string, BatchAllocation[]>,
  ) {
    // Copies, so lines of the same product share out its allocations in order
    const remaining = new Map(
      [...taken].map(([id, allocations]) => [
        id,
        allocations.map((a) => ({ ...a })),
      ]),
    );

    return dto.items.map((item) => {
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
