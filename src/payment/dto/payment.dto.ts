import { IsString, IsNotEmpty, IsEnum } from 'class-validator';
import { SubscriptionPlan } from '../../subscription/schemas/subscription.schema';

export class InitializePaymentDto {
  @IsEnum(SubscriptionPlan)
  @IsNotEmpty()
  plan: SubscriptionPlan;
}

/**
 * The plan is deliberately absent: it is read from the transaction the server
 * issued the reference for. When the client supplied it, a customer could pay
 * for the cheapest plan and ask for the most expensive one.
 */
export class VerifyPaymentDto {
  @IsString()
  @IsNotEmpty()
  reference: string;
}
