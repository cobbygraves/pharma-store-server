import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Product } from './schemas/product.schema';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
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
}
