import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
} from './schemas/subscription.schema';
import { CreateSubscriptionDto } from './dto/subscription.dto';
import { Employer } from '../employer/schemas/employer.schema';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';

// Base monthly price — adjust to your currency/pricing
export const BASE_MONTHLY_PRICE = 75;

export const PLAN_CONFIG = {
  [SubscriptionPlan.REGULAR]: { months: 1, discount: 0 },
  [SubscriptionPlan.SILVER]: { months: 3, discount: 0.1 },
  [SubscriptionPlan.GOLD]: { months: 6, discount: 0.25 },
  [SubscriptionPlan.PREMIUM]: { months: 12, discount: 0.4 },
};

@Injectable()
export class SubscriptionService {
  constructor(
    @InjectModel(Subscription.name)
    private subscriptionModel: Model<Subscription>,
    private configService: ConfigService,
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
  ) {}

  // Called on employer registration to start free trial
  async startTrial(employerId: string) {
    const existing = await this.subscriptionModel.findOne({ employerId });
    if (existing) return existing;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    return this.subscriptionModel.create({
      employerId,
      status: SubscriptionStatus.TRIAL,
      startDate,
      endDate,
      amountPaid: 0,
    });
  }

  async subscribe(employerId: string, dto: CreateSubscriptionDto) {
    const { plan, amountPaid, reference } = dto;
    const { months, discount } = PLAN_CONFIG[plan];
    const expectedAmount = BASE_MONTHLY_PRICE * months * (1 - discount);

    if (amountPaid < expectedAmount) {
      throw new BadRequestException(
        `Insufficient amount. Expected ${expectedAmount} for ${plan} plan`,
      );
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + months);

    const response: {
      status: boolean;
      message: string;
      data: { status: 'success' | 'fail' };
    } = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${this.configService.get('PAYSTACK_SECRET_KEY')}`,
        },
      },
    );

    if (response.data.status === 'success') {
      const subscription = await this.subscriptionModel.findOneAndUpdate(
        { employerId },
        {
          plan,
          status: SubscriptionStatus.ACTIVE,
          startDate,
          endDate,
          amountPaid,
        },
        { new: true, upsert: true },
      );

      return {
        message: 'Subscription activated successfully',
        data: subscription,
      };
    } else {
      throw new BadRequestException('Payment verification failed');
    }
  }

  async getStatus(employerId: string) {
    const subscription = await this.subscriptionModel.findOne({ employerId });
    if (!subscription) {
      throw new NotFoundException('No subscription found for this employer');
    }
    return { data: subscription };
  }

  async checkAccess(employerId: string) {
    const subscription = await this.subscriptionModel.findOne({ employerId });
    if (!subscription || !subscription.endDate) return false;
    if (subscription.status === SubscriptionStatus.EXPIRED) return false;
    return new Date() <= subscription.endDate;
  }

  getPlanPricing() {
    return Object.entries(PLAN_CONFIG).map(([plan, config]) => ({
      plan,
      months: config.months,
      discount: `${config.discount * 100}%`,
      price: BASE_MONTHLY_PRICE * config.months * (1 - config.discount),
    }));
  }

  // Runs every day at midnight to expire subscriptions
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async expireSubscriptions() {
    await this.subscriptionModel.updateMany(
      {
        endDate: { $lt: new Date() },
        status: { $ne: SubscriptionStatus.EXPIRED },
      },
      { status: SubscriptionStatus.EXPIRED },
    );
  }
}
