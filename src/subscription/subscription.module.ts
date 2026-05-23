import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SubscriptionService } from './subscription.service';
import { SubscriptionController } from './subscription.controller';
import {
  Subscription,
  SubscriptionSchema,
} from './schemas/subscription.schema';
import { Employer, EmployerSchema } from '../employer/schemas/employer.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { SubscriptionSubscriber } from '../subscribers/subscription.subscribe';
import {
  ExpoToken,
  ExpoTokenSchema,
} from '../notification/schemas/expo-token.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: Employer.name, schema: EmployerSchema },
      { name: ExpoToken.name, schema: ExpoTokenSchema },
    ]),
    AuthModule,
  ],
  controllers: [SubscriptionController],
  providers: [SubscriptionService, SubscriptionSubscriber],
  exports: [SubscriptionService],
})
export class SubscriptionModule {}
