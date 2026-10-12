import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Error as MongooseError, Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Cron } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Product, ProductBatch } from './schemas/product.schema';
import {
  CreateProductDto,
  UpdateBatchDto,
  UpdateProductDto,
} from './dto/product.dto';
import { Shop } from '../shop/schemas/shop.schema';

@Injectable()
export class ProductService implements OnModuleInit {
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    private eventEmitter: EventEmitter2,
  ) {}

  // One-off migration: give products created before batch tracking a single
  // batch holding their current stock, with an unknown expiry date
  async onModuleInit() {
    const products = await this.productModel.find({
      $or: [
        { batches: { $exists: false } },
        { batches: { $size: 0 }, quantity: { $gt: 0 } },
      ],
    });
    if (products.length === 0) return;

    await this.productModel.bulkWrite(
      products.map((product) => ({
        updateOne: {
          filter: { id: product.id },
          update: {
            $set: {
              batches:
                product.quantity > 0
                  ? [this.newBatch(product.quantity, product.costPrice)]
                  : [],
            },
          },
        },
      })),
    );
    console.log(`Migrated ${products.length} products to batch tracking`);
  }

  // Stock can only be received with an expiry date that is still ahead
  private assertFutureExpiry(expiryDate?: string) {
    if (!expiryDate) return;
    const today = new Date().toISOString().slice(0, 10);
    if (expiryDate.slice(0, 10) <= today) {
      throw new BadRequestException('Expiry date must be after today');
    }
  }

  private newBatch(
    quantity: number,
    costPrice: number,
    expiryDate?: string,
    batchNo?: string,
  ): ProductBatch {
    return {
      batchId: randomUUID(),
      batchNo,
      quantity,
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      costPrice,
      receivedAt: new Date(),
      lastExpiryAlert: null,
    };
  }

  // Order in which stock leaves the shelf: unknown expiry (oldest stock)
  // first, then earliest expiry first, with already-expired batches last
  private fefoOrder(batches: ProductBatch[]) {
    const now = Date.now();
    const rank = (b: ProductBatch) => {
      if (!b.expiryDate) return -Infinity;
      const time = new Date(b.expiryDate).getTime();
      return time <= now ? Infinity : time;
    };
    return [...batches].sort((a, b) => rank(a) - rank(b));
  }

  // Bring the batches in line with a new total sent by the client.
  // Increases become a new batch; decreases are taken FEFO.
  private reconcileBatches(
    product: Product,
    newQuantity: number,
    costPrice: number,
    expiryDate?: string,
    batchNo?: string,
  ) {
    // toObject() gives plain batch data; spreading a subdocument would copy
    // Mongoose internals instead of the fields
    const batches: ProductBatch[] =
      product.toObject<Pick<Product, 'batches'>>().batches ?? [];
    const current = batches.reduce((sum, b) => sum + b.quantity, 0);
    const diff = newQuantity - current;

    if (diff > 0) {
      const unknown = batches.find((b) => !b.expiryDate && !b.batchNo);
      if (!expiryDate && !batchNo && unknown) {
        unknown.quantity += diff;
      } else {
        batches.push(this.newBatch(diff, costPrice, expiryDate, batchNo));
      }
      return batches;
    }

    let remaining = -diff;
    for (const batch of this.fefoOrder(batches)) {
      if (remaining === 0) break;
      const taken = Math.min(batch.quantity, remaining);
      batch.quantity -= taken;
      remaining -= taken;
    }
    return batches.filter((b) => b.quantity > 0);
  }

  async createProduct(createProductDto: CreateProductDto) {
    const { expiryDate, batchNo, ...rest } = createProductDto;
    this.assertFutureExpiry(expiryDate);
    const productData = {
      id: randomUUID(),
      ...rest,
      batches:
        rest.quantity > 0
          ? [this.newBatch(rest.quantity, rest.costPrice, expiryDate, batchNo)]
          : [],
    };

    const newProduct = new this.productModel(productData);
    const product = await newProduct.save();

    return {
      message: 'Product created successfully',
      data: product,
    };
  }

  async getProducts(shopId: string) {
    const products = await this.productModel.find({ shopId }).sort({ name: 1 });

    return {
      message: 'Products fetched successfully',
      data: products,
    };
  }

  async searchProducts(searchTerm: string, shopId: string) {
    const products = await this.productModel
      .find({
        shopId,
        name: { $regex: searchTerm, $options: 'i' },
      })
      .sort({ name: 1 });

    return {
      message: 'Products searched successfully',
      data: products,
    };
  }

  async getProduct(id: string) {
    const product = await this.productModel.findOne({ id });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      message: 'Product fetched successfully',
      data: product,
    };
  }

  // Corrects the details of a batch already on the shelf. Past dates are
  // allowed so stock that has already expired can be recorded as such.
  async updateBatch(
    id: string,
    batchId: string,
    updateBatchDto: UpdateBatchDto,
  ) {
    const update: Record<string, unknown> = {};
    if (updateBatchDto.expiryDate !== undefined) {
      update['batches.$.expiryDate'] = new Date(updateBatchDto.expiryDate);
      // A new date restarts the alert sequence for this batch
      update['batches.$.lastExpiryAlert'] = null;
    }
    if (updateBatchDto.batchNo !== undefined) {
      update['batches.$.batchNo'] = updateBatchDto.batchNo.trim() || undefined;
    }

    const product = await this.productModel.findOneAndUpdate(
      { id, 'batches.batchId': batchId },
      { $set: update, $inc: { __v: 1 } },
      { returnDocument: 'after' },
    );

    if (!product) {
      throw new NotFoundException('Batch not found');
    }

    return {
      message: 'Batch updated successfully',
      data: product,
    };
  }

  async updateProduct(id: string, updateProductDto: UpdateProductDto) {
    const product = await this.productModel.findOne({ id });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const { expiryDate, batchNo, ...fields } = updateProductDto;
    this.assertFutureExpiry(expiryDate);
    if (fields.quantity !== undefined && fields.quantity !== product.quantity) {
      product.batches = this.reconcileBatches(
        product,
        fields.quantity,
        fields.costPrice ?? product.costPrice,
        expiryDate,
        batchNo,
      );
    }
    product.set(fields);
    try {
      await product.save();
    } catch (error) {
      if (error instanceof MongooseError.VersionError) {
        throw new ConflictException(
          'This product was sold or changed while you were editing it. Reload and try again.',
        );
      }
      throw error;
    }

    return {
      message: 'Product updated successfully',
      data: product,
    };
  }

  // Runs every Monday at midnight to check for low stock products
  @Cron('0 0 * * 1')
  async checkLowStockProducts() {
    try {
      // Find all products where quantity <= lowStockAlert
      const allProducts = await this.productModel.find();
      const lowStockProducts = allProducts.filter(
        (product) =>
          product.quantity > 0 && product.quantity <= product.lowStockAlert,
      );

      if (lowStockProducts.length === 0) {
        console.log('No low stock products found');
        return;
      }

      // Get unique shop IDs
      const shopIds = [
        ...new Set(lowStockProducts.map((product) => product.shopId)),
      ];

      // Fetch shops with employer information
      const shops = await this.shopModel.find({
        id: { $in: shopIds },
      });

      // Create a map for quick shop lookup
      const shopMap = new Map(shops.map((shop) => [shop.id, shop]));

      // Prepare product data with employer info
      const productsWithEmployerInfo = lowStockProducts
        .map((product) => {
          const shop = shopMap.get(product.shopId);
          if (!shop) return null;

          return {
            productId: product.id,
            productName: product.name,
            quantity: product.quantity,
            lowStockAlert: product.lowStockAlert,
            shopId: product.shopId,
            employerId: shop.employerId,
          };
        })
        .filter((item) => item !== null);

      if (productsWithEmployerInfo.length === 0) {
        console.log('No shops found for low stock products');
        return;
      }

      // Emit event with low stock product info
      this.eventEmitter.emit('product:low-stock', productsWithEmployerInfo);

      console.log(
        `Found ${productsWithEmployerInfo.length} low stock products across ${shopIds.length} shops`,
      );
    } catch (error) {
      console.error('Error in checkLowStockProducts cron job:', error);
    }
  }
}
