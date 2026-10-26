import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum SubscriptionPlan {
  REGULAR = 'REGULAR', // 1 month
  SILVER = 'SILVER', // 3 months, 10% off
  GOLD = 'GOLD', // 6 months, 25% off
  PREMIUM = 'PREMIUM', // 12 months, 40% off
}

export enum SubscriptionStatus {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
}

/** The plans that include push notifications and offline selling */
export const PREMIUM_PLANS = [
  SubscriptionPlan.SILVER,
  SubscriptionPlan.GOLD,
  SubscriptionPlan.PREMIUM,
];

/**
 * Matches the subscriptions of these employers that are on one of the
 * PREMIUM_PLANS and still running (or, with includeExpired, ever were).
 */
export const premiumPlanFilter = (
  employerIds: string[],
  { includeExpired = false } = {},
) => ({
  employerId: { $in: employerIds },
  plan: { $in: PREMIUM_PLANS },
  ...(!includeExpired && {
    status: { $ne: SubscriptionStatus.EXPIRED },
    endDate: { $gte: new Date() },
  }),
});

@Schema({ timestamps: true })
export class Subscription extends Document {
  @Prop({ required: true, unique: true })
  employerId: string = '';

  @Prop({ enum: SubscriptionPlan, default: null })
  plan?: SubscriptionPlan;

  @Prop({ enum: SubscriptionStatus, default: SubscriptionStatus.TRIAL })
  status: SubscriptionStatus = SubscriptionStatus.TRIAL;

  @Prop({ required: true })
  startDate?: Date;

  @Prop({ required: true })
  endDate?: Date;

  @Prop({ default: 0 })
  amountPaid: number = 0;
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);
