import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SubscriptionPlan } from '../../subscription/schemas/subscription.schema';

export enum PaymentTransactionStatus {
  /** Reference issued and quoted, no confirmed payment yet. */
  PENDING = 'PENDING',
  /** A confirmed payment has activated a subscription. Terminal. */
  CONSUMED = 'CONSUMED',
}

/**
 * One row per checkout the server has issued a reference for, written *before*
 * the customer pays. That ordering is what makes the rest of the flow safe:
 *
 *  - the plan and the amount are fixed here, server-side, so a client cannot
 *    claim a PREMIUM plan for a REGULAR payment;
 *  - the row binds the reference to one employer, so a reference cannot be
 *    redeemed by whoever presents it;
 *  - the webhook can find out who paid without trusting client-sent metadata,
 *    which is what lets a payment still activate when the customer closes the
 *    app before the callback fires;
 *  - the PENDING -> CONSUMED transition is a single atomic update, so a
 *    payment activates exactly once no matter how many times the webhook and
 *    the client callback race each other.
 */
@Schema({ timestamps: true })
export class PaymentTransaction extends Document {
  @Prop({ required: true, unique: true })
  reference: string = '';

  @Prop({ required: true, index: true })
  employerId: string = '';

  @Prop({ enum: SubscriptionPlan, required: true })
  plan?: SubscriptionPlan;

  @Prop({
    enum: PaymentTransactionStatus,
    default: PaymentTransactionStatus.PENDING,
    index: true,
  })
  status: PaymentTransactionStatus = PaymentTransactionStatus.PENDING;

  /** Minor units (pesewas) quoted at checkout. The payment must cover this. */
  @Prop({ required: true })
  expectedAmount: number = 0;

  /** Minor units actually charged, filled in once Paystack confirms. */
  @Prop({ type: Number, default: null })
  paidAmount?: number | null;

  @Prop({ required: true })
  currency: string = '';

  @Prop({ type: String, default: null })
  customerEmail?: string | null;

  @Prop({ type: Date, default: null })
  paidAt?: Date | null;

  /** 'webhook' or 'callback' — which path actually activated the plan. */
  @Prop({ type: String, default: null })
  settledVia?: string | null;
}

export const PaymentTransactionSchema =
  SchemaFactory.createForClass(PaymentTransaction);
