import { IsString, IsNotEmpty, IsEnum } from 'class-validator';
import { SubscriptionPlan } from '../../subscription/schemas/subscription.schema';

export class VerifyPaymentDto {
  @IsString()
  @IsNotEmpty()
  reference: string;

  @IsEnum(SubscriptionPlan)
  @IsNotEmpty()
  plan: SubscriptionPlan;
}
