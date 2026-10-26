import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Transaction, TransactionSchema } from './schemas/transaction.schema';
import { Shop, ShopSchema } from '../shop/schemas/shop.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import { Employer, EmployerSchema } from '../employer/schemas/employer.schema';
import {
  ExpoToken,
  ExpoTokenSchema,
} from '../notification/schemas/expo-token.schema';
import { TransactionService } from './transaction.service';
import { TransactionController } from './transaction.controller';
import { AuthModule } from '../authentication/auth/auth.module';
import { SubscriptionModule } from '../subscription/subscription.module';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';
import { TransactionSubscriber } from '../subscribers/transaction.subscribe';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: Shop.name, schema: ShopSchema },
      { name: Employee.name, schema: EmployeeSchema },
      { name: Employer.name, schema: EmployerSchema },
      { name: ExpoToken.name, schema: ExpoTokenSchema },
    ]),
    AuthModule,
    SubscriptionModule,
    NotificationModule,
  ],
  controllers: [TransactionController],
  providers: [TransactionService, SubscriptionGuard, TransactionSubscriber],
  exports: [TransactionService],
})
export class TransactionModule {}
