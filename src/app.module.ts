import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AllExceptionsFilter } from './filters/http-exception.filter';
import { AuthContextInterceptor } from './authentication/interceptors/auth-context.interceptor';
import { AuthModule } from './authentication/auth/auth.module';
import { EmployeeModule } from './employee/employee.module';
import { EmployerModule } from './employer/employer.module';
import { LogModule } from './log/log.module';
import { ProductModule } from './product/product.module';
import { ShopModule } from './shop/shop.module';
import { TransactionModule } from './transaction/transaction.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { PaymentModule } from './payment/payment.module';
import { NotificationModule } from './notification/notification.module';
import { ReceiptModule } from './receipt/receipt.module';
import { PaymentRequestModule } from './payment-request/payment-request.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { SaleModule } from './sale/sale.module';
import { EventEmitterModule } from '@nestjs/event-emitter';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRootAsync({
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGO_URL'),
        retryAttempts: 5,
        retryDelay: 3000,
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    EmployeeModule,
    EmployerModule,
    LogModule,
    ProductModule,
    ShopModule,
    TransactionModule,
    AnalyticsModule,
    SubscriptionModule,
    PaymentModule,
    NotificationModule,
    ReceiptModule,
    PaymentRequestModule,
    SaleModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    AllExceptionsFilter,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuthContextInterceptor,
    },
  ],
})
export class AppModule {}
