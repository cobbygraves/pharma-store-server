import { IsEnum, IsNotEmpty, IsNumber, IsPositive } from 'class-validator';
import { SubscriptionPlan } from '../schemas/subscription.schema';

export class CreateSubscriptionDto {
  @IsEnum(SubscriptionPlan)
  @IsNotEmpty()
  plan: SubscriptionPlan = SubscriptionPlan.REGULAR;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  amountPaid: number = 0;
}
