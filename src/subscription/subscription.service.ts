import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cron } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
  premiumPlanFilter,
} from './schemas/subscription.schema';
import { CreateSubscriptionDto } from './dto/subscription.dto';
import { Employer } from '../employer/schemas/employer.schema';

// Base monthly price — adjust to your currency/pricing
export const BASE_MONTHLY_PRICE = 75;

export const PLAN_CONFIG = {
  [SubscriptionPlan.REGULAR]: { months: 1, discount: 0 },
  [SubscriptionPlan.SILVER]: { months: 3, discount: 0.05 },
  [SubscriptionPlan.GOLD]: { months: 6, discount: 0.2 },
  [SubscriptionPlan.PREMIUM]: { months: 12, discount: 0.35 },
};

@Injectable()
export class SubscriptionService {
  constructor(
    @InjectModel(Subscription.name)
    private subscriptionModel: Model<Subscription>,
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
    private eventEmitter: EventEmitter2,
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
    const { plan, amountPaid } = dto;
    const { months, discount } = PLAN_CONFIG[plan];
    const expectedAmount = BASE_MONTHLY_PRICE * months * (1 - discount);

    // Compared in minor units: a price carrying pesewas is not exactly
    // representable as a float, so a customer who paid the correct amount could
    // otherwise be rejected by a hair after their card had already been charged.
    if (Math.round(amountPaid * 100) < Math.round(expectedAmount * 100)) {
      throw new BadRequestException(
        `Insufficient amount. Expected ${expectedAmount} for ${plan} plan`,
      );
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + months);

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

  /** Whether the employer's running plan includes offline selling */
  async hasPremiumPlan(employerId: string) {
    const subscription = await this.subscriptionModel.exists(
      premiumPlanFilter([employerId]),
    );
    return !!subscription;
  }

  getPlanPricing() {
    return Object.entries(PLAN_CONFIG).map(([plan, config]) => ({
      plan,
      months: config.months,
      discount: `${config.discount * 100}%`,
      price: BASE_MONTHLY_PRICE * config.months * (1 - config.discount),
    }));
  }

  // Runs every Monday at midnight to check subscription status and emit events for subscriptions due soon
  @Cron('0 0 * * 1')
  async expireSubscriptions() {
    const now = new Date();
    const sevenDaysLater = new Date();
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);
    const employerIds: { id: string; expired: boolean; daysLeft?: number }[] =
      [];

    // Get all subscriptions to check
    const subscriptions = await this.subscriptionModel.find({
      status: { $ne: SubscriptionStatus.EXPIRED },
    });

    for (const subscription of subscriptions) {
      if (!subscription.endDate) continue;

      const daysLeft = Math.ceil(
        (subscription.endDate.getTime() - now.getTime()) /
          (1000 * 60 * 60 * 24),
      );

      // If subscription has expired
      if (daysLeft <= 0) {
        await this.subscriptionModel.updateOne(
          { _id: subscription._id },
          { status: SubscriptionStatus.EXPIRED },
        );
        employerIds.push({ id: subscription.employerId, expired: true });
      }
      // If subscription is expiring within 7 days (but not expired)
      else if (daysLeft <= 7) {
        employerIds.push({
          id: subscription.employerId,
          expired: false,
          daysLeft: daysLeft,
        });
      }
    }

    if (employerIds.length > 0) {
      this.eventEmitter.emit('subscription:due', employerIds);
    }
  }
}
