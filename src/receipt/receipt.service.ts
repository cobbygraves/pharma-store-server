import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Receipt, ReceiptLine } from './schemas/receipt.schema';
import { Shop } from '../shop/schemas/shop.schema';
import { Employee } from '../employee/schemas/employee.schema';
import { CreateReceiptDto, ShopReceiptFilterDto } from './dto/receipt.dto';

@Injectable()
export class ReceiptService {
  constructor(
    @InjectModel(Receipt.name) private receiptModel: Model<Receipt>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
  ) {}

  async createReceipt(
    receiptDto: CreateReceiptDto | { products: ReceiptLine[] },
    employeeId: string,
    shopId: string,
  ) {
    const shop = await this.shopModel.findOne({ id: shopId });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    const employee = await this.employeeModel.findOne({ id: employeeId });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Generate receipt code based on shop's receipt count
    const shopReceiptCount = await this.receiptModel.countDocuments({ shopId });
    const code = `RCP${String(shopReceiptCount + 1).padStart(3, '0')}`;

    const newReceipt = new this.receiptModel({
      id: randomUUID(),
      code,
      employeeId,
      shopId,
      products: receiptDto.products,
      shop: {
        name: shop.name,
        location: shop.location,
      },
      employee: employee.username,
    });

    await newReceipt.save();

    return newReceipt;
  }

  async getReceipts(filterDto: ShopReceiptFilterDto) {
    const {
      shopId,
      startDate,
      employeeId,
      endDate,
      currentPage = 1,
      limit = 10,
    } = filterDto;
    const filter: any = {};

    if (shopId && shopId.trim()) filter.shopId = shopId;

    if (employeeId && employeeId.trim()) filter.employeeId = employeeId;

    if (startDate && startDate.trim()) {
      if (!filter.createdAt) filter.createdAt = {};
      filter.createdAt.$gte = new Date(startDate);
    }
    if (endDate && endDate.trim()) {
      if (!filter.createdAt) filter.createdAt = {};
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = endOfDay;
    }

    const skip = (currentPage - 1) * limit;
    const [total, receipt] = await Promise.all([
      this.receiptModel.countDocuments(filter),
      this.receiptModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return {
      message: 'receipt fetched successfully',
      data: receipt,
      total,
      currentPage,
      limit,
    };
  }

  async getReceiptById(receiptId: string) {
    const receipt = await this.receiptModel.findOne({ id: receiptId });
    if (!receipt) {
      throw new NotFoundException('Receipt not found');
    }
    return receipt;
  }
}
