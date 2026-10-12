import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '../product/schemas/product.schema';
import { Shop, ShopSchema } from '../shop/schemas/shop.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { ReceiptModule } from '../receipt/receipt.module';
import { SaleService } from './sale.service';
import { SaleController } from './sale.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Shop.name, schema: ShopSchema },
      // Needed by EmployeeStatusGuard
      { name: Employee.name, schema: EmployeeSchema },
    ]),
    AuthModule,
    ReceiptModule,
  ],
  controllers: [SaleController],
  providers: [SaleService],
})
export class SaleModule {}
