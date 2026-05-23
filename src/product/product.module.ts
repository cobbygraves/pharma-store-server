import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { Product, ProductSchema } from './schemas/product.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { EmployeeModule } from '../employee/employee.module';
import { Shop, ShopSchema } from '../shop/schemas/shop.schema';
import {
  ExpoToken,
  ExpoTokenSchema,
} from '../notification/schemas/expo-token.schema';
import { NotificationModule } from '../notification/notification.module';
import { ProductLowStockSubscriber } from '../subscribers/product-low-stock.subscribe';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Shop.name, schema: ShopSchema },
      { name: ExpoToken.name, schema: ExpoTokenSchema },
    ]),
    AuthModule,
    EmployeeModule,
    NotificationModule,
  ],
  providers: [ProductService, ProductLowStockSubscriber],
  controllers: [ProductController],
  exports: [ProductService],
})
export class ProductModule {}
