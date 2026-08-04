import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomBytes, randomUUID } from 'crypto';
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
   * Six uppercase hex digits, e.g. `A3F91C`. The requesting employee writes it
   * down for the purchaser, who reads it back to whoever authorizes the payment,
   * so it has to be short and unambiguous when handwritten.
   *
   * Receipts derive their code from a per-shop document count, but payment
   * requests are deleted once authorized, so a count would go backwards and
   * reissue codes that already existed. Random avoids that. 16.7M combinations
   * against a handful of live requests makes a clash unlikely, and the retry
   * covers it rather than letting the unique index reject the request.
   */
  private async generateCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = randomBytes(3).toString('hex').toUpperCase();

      const taken = await this.paymentRequestModel.exists({ code });
      if (!taken) return code;
    }

    throw new ConflictException(
      'Could not allocate a payment request code, please try again',
    );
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
      code: await this.generateCode(),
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
   * Gate shared by both outcomes of a request — authorized or declined. Either
   * way the request is removed, and either way only an employee holding
   * `authorizePayment` in the same shop may do it.
   */
  private async assertMayDecide(id: string, employeeId: string) {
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

    return paymentRequest;
  }

  /**
   * Clears a request once the client has taken payment and issued the receipt,
   * so it drops off the authorize list.
   */
  async authorizePaymentRequest(id: string, employeeId: string) {
    await this.assertMayDecide(id, employeeId);

    await this.paymentRequestModel.deleteOne({ id });

    return { message: 'Payment request authorized successfully' };
  }

  /**
   * Rejects a request outright: no payment is taken and no receipt is issued,
   * the request simply stops being pending. The cart is not kept, so declining
   * asks the selling employee to start over.
   */
  async declinePaymentRequest(id: string, employeeId: string) {
    await this.assertMayDecide(id, employeeId);

    await this.paymentRequestModel.deleteOne({ id });

    return { message: 'Payment request declined successfully' };
  }
}
