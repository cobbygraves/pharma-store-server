import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '../product/schemas/product.schema';
import { Shop, ShopSchema } from '../shop/schemas/shop.schema';
import {
  ShopDevice,
  ShopDeviceSchema,
} from '../shop/schemas/shop-device.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import {
  Transaction,
  TransactionSchema,
} from '../transaction/schemas/transaction.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { NotificationModule } from '../notification/notification.module';
import { ReceiptModule } from '../receipt/receipt.module';
import { SaleService } from './sale.service';
import { SaleController } from './sale.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Shop.name, schema: ShopSchema },
      // To check the selling device's offline permission
      { name: ShopDevice.name, schema: ShopDeviceSchema },
      // Needed by EmployeeStatusGuard, and to check who made offline sales
      { name: Employee.name, schema: EmployeeSchema },
      // Offline sales from a day already closed are booked as a transaction
      { name: Transaction.name, schema: TransactionSchema },
    ]),
    AuthModule,
    NotificationModule,
    ReceiptModule,
  ],
  controllers: [SaleController],
  providers: [SaleService],
})
export class SaleModule {}
