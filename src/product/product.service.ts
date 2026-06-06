import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Cron } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Product } from './schemas/product.schema';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { Shop } from '../shop/schemas/shop.schema';

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    private eventEmitter: EventEmitter2,
  ) {}

  async createProduct(createProductDto: CreateProductDto) {
    const productData = {
      id: randomUUID(),
      ...createProductDto,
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

  async updateProduct(id: string, updateProductDto: UpdateProductDto) {
    const product = await this.productModel.findOneAndUpdate(
      { id },
      updateProductDto,
      { new: true },
    );

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      message: 'Product updated successfully',
      data: product,
    };
  }

  // Runs every 3 days to check for low stock products
  @Cron('0 0 */3 * *')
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
