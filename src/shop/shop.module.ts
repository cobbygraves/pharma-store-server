import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ShopService } from './shop.service';
import { ShopController } from './shop.controller';
import { Shop, ShopSchema } from './schemas/shop.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import {
  Transaction,
  TransactionSchema,
} from '../transaction/schemas/transaction.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { SubscriptionModule } from '../subscription/subscription.module';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Shop.name, schema: ShopSchema },
      { name: Employee.name, schema: EmployeeSchema },
      { name: Transaction.name, schema: TransactionSchema },
    ]),
    AuthModule,
    SubscriptionModule,
    NotificationModule,
  ],
  providers: [ShopService, SubscriptionGuard],
  controllers: [ShopController],
  exports: [ShopService],
})
export class ShopModule {}
