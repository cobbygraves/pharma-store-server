import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Cron } from '@nestjs/schedule';
import { Shop } from './schemas/shop.schema';
import { ShopDevice } from './schemas/shop-device.schema';
import { CreateShopDto, UpdateShopDto } from './dto/shop.dto';
import {
  SALES_MANAGER,
  Transaction,
  TransactionType,
} from '../transaction/schemas/transaction.schema';
import { Employee } from '../employee/schemas/employee.schema';
import { NotificationService } from '../notification/notification.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ShopService {
  private systemEmployeeId: string | null = null;

  constructor(
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
    @InjectModel(ShopDevice.name) private deviceModel: Model<ShopDevice>,
    private notificationService: NotificationService,
    private eventEmitter: EventEmitter2,
  ) {}
  async createShop(createShopDto: CreateShopDto, employerId: string) {
    const newShop = new this.shopModel({
      id: randomUUID(),
      name: createShopDto.name,
      location: createShopDto.location,
      hasPaymentAuthorization: createShopDto.hasPaymentAuthorization ?? false,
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
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }
    if (updateShopDto.paymentAmount) {
      // A sale: add the amount to the running total.
      updateShopDto.currentSales = (
        parseFloat(shop.currentSales) + parseFloat(updateShopDto.paymentAmount)
      ).toString();
    } else if (updateShopDto.isSalesOpen === true) {
      // Opening a new sales day: start the total from zero.
      updateShopDto.currentSales = '0';
    }
    // Any other update (e.g. toggling hasPaymentAuthorization) leaves
    // currentSales untouched — resetting it here would wipe the day's sales.

    delete updateShopDto.paymentAmount;

    const updatedShop = await this.shopModel.findOneAndUpdate(
      { id },
      updateShopDto,
      { new: true },
    );

    // Authorizing a payment needs the server, so a shop that requires it
    // cannot sell offline
    if (updateShopDto.hasPaymentAuthorization === true) {
      await this.deviceModel.updateMany(
        { shopId: id },
        { $set: { offlineUntil: null } },
      );
    }

    return {
      message: 'Shop updated successfully',
      data: updatedShop,
    };
  }

  @Cron('0 45 23 * * *')
  async resetDailySales() {
    console.log('Running daily sales reset at 11:45pm...');
    try {
      // Get all shops with currentSales > 0
      const shopsWithSales = await this.shopModel.find({
        currentSales: { $gt: '0' },
      });

      // Create transactions for shops with sales before resetting
      for (const shop of shopsWithSales) {
        const currentSalesAmount = parseFloat(shop.currentSales);
        if (currentSalesAmount > 0) {
          const transactionId = randomUUID();
          await this.transactionModel.create({
            id: transactionId,
            type: TransactionType.INCOME,
            amount: currentSalesAmount,
            shopId: shop.id,
            employeeId: SALES_MANAGER.id,
            employee: { username: SALES_MANAGER.username },
            shop: { name: shop.name },
            employerId: shop.employerId,
            description: `Daily sales`,
          });

          // Create notification for the transaction
          await this.notificationService.create({
            employerId: shop.employerId,
            title: 'Transaction',
            message: `Daily sales transaction created for ${shop.name} - Amount: $${currentSalesAmount}`,
          });

          this.eventEmitter.emit('transaction.created', {
            employerId: shop.employerId,
          });

          console.log(
            `Created transaction for shop ${shop.name} with amount ${currentSalesAmount}`,
          );
        }
      }

      // Reset all shops. Offline sales made before this moment that sync
      // later are booked to their own day, not added to tomorrow's total.
      await this.shopModel.updateMany(
        {},
        {
          currentSales: '0',
          isSalesOpen: false,
          lastSalesResetAt: new Date(),
        },
      );
      console.log('Daily sales reset completed successfully');
    } catch (error) {
      console.error('Error resetting daily sales:', error);
    }
  }
}
