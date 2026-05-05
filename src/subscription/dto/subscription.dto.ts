import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
} from 'class-validator';
import { SubscriptionPlan } from '../schemas/subscription.schema';

export class CreateSubscriptionDto {
  @IsEnum(SubscriptionPlan)
  @IsNotEmpty()
  plan: SubscriptionPlan = SubscriptionPlan.REGULAR;
  @IsString()
  reference: string = '';
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  amountPaid: number = 0;
}
