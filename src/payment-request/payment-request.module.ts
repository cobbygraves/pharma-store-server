import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PaymentRequest,
  PaymentRequestSchema,
} from './schemas/payment-request.schema';
import { Shop, ShopSchema } from '../shop/schemas/shop.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { PaymentRequestService } from './payment-request.service';
import { PaymentRequestController } from './payment-request.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PaymentRequest.name, schema: PaymentRequestSchema },
      { name: Shop.name, schema: ShopSchema },
      { name: Employee.name, schema: EmployeeSchema },
    ]),
    AuthModule,
  ],
  controllers: [PaymentRequestController],
  providers: [PaymentRequestService],
  exports: [PaymentRequestService],
})
export class PaymentRequestModule {}
