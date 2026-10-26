import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ShopService } from './shop.service';
import { ShopController } from './shop.controller';
import { Shop, ShopSchema } from './schemas/shop.schema';
import { ShopDevice, ShopDeviceSchema } from './schemas/shop-device.schema';
import { OfflineSellingService } from './offline-selling.service';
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
      { name: ShopDevice.name, schema: ShopDeviceSchema },
      { name: Employee.name, schema: EmployeeSchema },
      { name: Transaction.name, schema: TransactionSchema },
    ]),
    AuthModule,
    SubscriptionModule,
    NotificationModule,
  ],
  providers: [ShopService, OfflineSellingService, SubscriptionGuard],
  controllers: [ShopController],
  exports: [ShopService],
})
export class ShopModule {}
