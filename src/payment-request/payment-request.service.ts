import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { PaymentRequest } from './schemas/payment-request.schema';
import { CreatePaymentRequestDto } from './dto/payment-request.dto';
import { Shop } from '../shop/schemas/shop.schema';
import { Employee } from '../employee/schemas/employee.schema';

@Injectable()
export class PaymentRequestService {
  constructor(
    @InjectModel(PaymentRequest.name)
    private paymentRequestModel: Model<PaymentRequest>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
  ) {}

  /**
   * Receipts derive their code from a per-shop document count, but payment
   * requests are deleted once authorized, so a count would go backwards and
   * reissue codes that already existed. Timestamp + random keeps codes unique
   * for the lifetime of the collection.
   */
  private generateCode(): string {
    const stamp = Date.now().toString(36).slice(-4).toUpperCase();
    const random = randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase();
    return `AUTH-${stamp}${random}`;
  }

  async createPaymentRequest(
    paymentRequestDto: CreatePaymentRequestDto,
    employeeId: string,
    shopId: string,
  ) {
    if (!shopId) {
      throw new BadRequestException('Employee is not assigned to a shop');
    }

    const shop = await this.shopModel.findOne({ id: shopId });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    const employee = await this.employeeModel.findOne({ id: employeeId });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const newPaymentRequest = new this.paymentRequestModel({
      id: randomUUID(),
      code: this.generateCode(),
      employeeId,
      shopId,
      products: paymentRequestDto.products,
      shop: {
        name: shop.name,
        location: shop.location,
      },
      employee: employee.username,
    });

    await newPaymentRequest.save();

    return newPaymentRequest;
  }

  async getPaymentRequestsByShop(shopId: string) {
    const paymentRequests = await this.paymentRequestModel
      .find({ shopId })
      .sort({ createdAt: -1 })
      .lean();

    return {
      message: 'Payment requests fetched successfully',
      data: paymentRequests,
    };
  }

  async getPaymentRequest(id: string) {
    const paymentRequest = await this.paymentRequestModel
      .findOne({ id })
      .lean();

    if (!paymentRequest) {
      throw new NotFoundException('Payment request not found');
    }

    return {
      message: 'Payment request fetched successfully',
      data: paymentRequest,
    };
  }

  /**
   * Clears a request once the client has taken payment and issued the receipt,
   * so it drops off the authorize list.
   */
  async authorizePaymentRequest(id: string, employeeId: string) {
    // Read the permission from the database rather than the access token, so a
    // freshly granted permission works without the employee re-logging in.
    const employee = await this.employeeModel.findOne({ id: employeeId });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!employee.authorizePayment) {
      throw new ForbiddenException('You are not allowed to authorize payments');
    }

    const paymentRequest = await this.paymentRequestModel.findOne({ id });
    if (!paymentRequest) {
      throw new NotFoundException('Payment request not found');
    }

    if (paymentRequest.shopId !== employee.shopId) {
      throw new ForbiddenException('Payment request belongs to another shop');
    }

    await this.paymentRequestModel.deleteOne({ id });

    return { message: 'Payment request authorized successfully' };
  }
}
