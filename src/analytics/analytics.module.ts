import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { Transaction, TransactionSchema } from '../transaction/schemas/transaction.schema';
import { Receipt, ReceiptSchema } from '../receipt/schemas/receipt.schema';
import { Shop, ShopSchema } from '../shop/schemas/shop.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { SubscriptionModule } from '../subscription/subscription.module';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: Receipt.name, schema: ReceiptSchema },
      { name: Shop.name, schema: ShopSchema },
    ]),
    AuthModule,
    SubscriptionModule,
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, SubscriptionGuard],
})
export class AnalyticsModule {}
