import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Transaction, TransactionSchema } from './schemas/transaction.schema';
import { Shop, ShopSchema } from '../shop/schemas/shop.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import { TransactionService } from './transaction.service';
import { TransactionController } from './transaction.controller';
import { AuthModule } from '../authentication/auth/auth.module';
import { SubscriptionModule } from '../subscription/subscription.module';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: Shop.name, schema: ShopSchema },
      { name: Employee.name, schema: EmployeeSchema },
    ]),
    AuthModule,
    SubscriptionModule,
  ],
  controllers: [TransactionController],
  providers: [TransactionService, SubscriptionGuard],
  exports: [TransactionService],
})
export class TransactionModule {}
