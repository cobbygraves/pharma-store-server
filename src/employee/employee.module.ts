import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EmployeeService } from './employee.service';
import { EmployeeController } from './employee.controller';
import { Employee, EmployeeSchema } from './schemas/employee.schema';
import { Employer, EmployerSchema } from '../employer/schemas/employer.schema';
import { EmployeeOtp, EmployeeOtpSchema } from './schemas/employee-otp.schema';
import { ShopSchema, Shop } from '../shop/schemas/shop.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { EmployeeStatusGuard } from '../authentication/guards/employee-status.guard';
import { SubscriptionModule } from '../subscription/subscription.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Employee.name, schema: EmployeeSchema },
      { name: Employer.name, schema: EmployerSchema },
      { name: EmployeeOtp.name, schema: EmployeeOtpSchema },
      { name: Shop.name, schema: ShopSchema },
    ]),
    AuthModule,
    SubscriptionModule,
  ],
  providers: [EmployeeService, EmployeeStatusGuard],
  controllers: [EmployeeController],
  exports: [EmployeeService, EmployeeStatusGuard, MongooseModule],
})
export class EmployeeModule {}
