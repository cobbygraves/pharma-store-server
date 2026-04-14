import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Cron } from '@nestjs/schedule';
import { Shop } from './schemas/shop.schema';
import { CreateShopDto, UpdateShopDto } from './dto/shop.dto';
import {
  Transaction,
  TransactionType,
} from '../transaction/schemas/transaction.schema';
import { Employee } from '../employee/schemas/employee.schema';

@Injectable()
export class ShopService {
  private systemEmployeeId: string | null = null;

  constructor(
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
  ) {}

  private async getOrCreateSystemEmployee() {
    if (this.systemEmployeeId) {
      return this.systemEmployeeId;
    }

    // Try to find existing system employee
    let systemEmployee = await this.employeeModel.findOne({
      username: 'SYSTEM',
    });

    if (!systemEmployee) {
      // Create a system employee if it doesn't exist
      systemEmployee = await this.employeeModel.create({
        id: uuidv4(),
        username: 'SYSTEM',
        mobile: 'system@automated',
        role: 'EMPLOYEE',
        employerId: 'system',
        shopId: 'system',
        shop: {
          name: 'SYSTEM',
        },
        isActive: true,
      });
      console.log('System employee created for automated transactions');
    }

    this.systemEmployeeId = systemEmployee.id;
    return systemEmployee.id;
  }

  async createShop(createShopDto: CreateShopDto, employerId: string) {
    const newShop = new this.shopModel({
      id: uuidv4(),
      name: createShopDto.name,
      location: createShopDto.location,
      employerId,
    });

    const shop = await newShop.save();

    // Return shop data without createdAt
    const { createdAt, ...shopInfo } = shop.toObject();

    return {
      message: 'Shop created successfully',
      data: shopInfo,
    };
  }

  async getShops(employerId: string) {
    const shops = await this.shopModel
      .find({ employerId })
      .select('-createdAt')
      .lean();

    return {
      message: 'Shops fetched successfully',
      data: shops,
    };
  }

  async getShop(id: string) {
    const shop = await this.shopModel.findOne({ id });

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    return {
      message: 'Shop fetched successfully',
      data: shop,
    };
  }

  async updateShop(id: string, updateShopDto: UpdateShopDto) {
    const shop = await this.shopModel.findOne({ id });
    let updatedSales = '';
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }
    if (updateShopDto.paymentAmount) {
      updatedSales = (
        parseFloat(shop.currentSales) + parseFloat(updateShopDto.paymentAmount)
      ).toString();
      updateShopDto.currentSales = updatedSales;
    } else {
      updateShopDto.currentSales = '0';
    }

    const updatedShop = await this.shopModel.findOneAndUpdate(
      { id },
      updateShopDto,
      { new: true },
    );

    return {
      message: 'Shop updated successfully',
      data: updatedShop,
    };
  }

  @Cron('0 45 23 * * *')
  async resetDailySales() {
    console.log('Running daily sales reset at 11:30pm...');
    try {
      // Get or create system employee for automated transactions
      const systemEmployeeId = await this.getOrCreateSystemEmployee();

      // Verify system employee is still active
      const systemEmployee = await this.employeeModel.findOne({
        id: systemEmployeeId,
      });

      if (!systemEmployee || !systemEmployee.isActive) {
        throw new Error('System employee is not active');
      }

      // Get all shops with currentSales > 0
      const shopsWithSales = await this.shopModel.find({
        currentSales: { $gt: '0' },
      });

      // Create transactions for shops with sales before resetting
      for (const shop of shopsWithSales) {
        const currentSalesAmount = parseFloat(shop.currentSales);
        if (currentSalesAmount > 0) {
          await this.transactionModel.create({
            id: uuidv4(),
            type: TransactionType.INCOME,
            amount: currentSalesAmount,
            shopId: shop.id,
            employeeId: systemEmployeeId,
            shop: { name: shop.name },
            description: `Daily sales income for ${new Date().toLocaleDateString()}`,
          });
          console.log(
            `Created transaction for shop ${shop.name} with amount ${currentSalesAmount}`,
          );
        }
      }

      // Reset all shops
      await this.shopModel.updateMany(
        {},
        {
          currentSales: '0',
          isSalesOpen: false,
        },
      );
      console.log('Daily sales reset completed successfully');
    } catch (error) {
      console.error('Error resetting daily sales:', error);
    }
  }
}
