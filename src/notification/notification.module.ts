import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import {
  Notification,
  NotificationSchema,
} from './schemas/notification.schema';
import { ExpoToken, ExpoTokenSchema } from './schemas/expo-token.schema';
import {
  Subscription,
  SubscriptionSchema,
} from '../subscription/schemas/subscription.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import { AuthModule } from '../authentication/auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
      { name: ExpoToken.name, schema: ExpoTokenSchema },
      // Push notifications go to the employees of employers on a premium plan
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: Employee.name, schema: EmployeeSchema },
    ]),
    AuthModule,
  ],
  controllers: [NotificationController],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
