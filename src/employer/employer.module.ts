import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EmployerService } from './employer.service';
import { EmployerController } from './employer.controller';
import { Employer, EmployerSchema } from './schemas/employer.schema';
import { EmployerOtp, EmployerOtpSchema } from './schemas/employer-otp.schema';
import { Employee, EmployeeSchema } from '../employee/schemas/employee.schema';
import { AuthModule } from '../authentication/auth/auth.module';
import { SubscriptionModule } from '../subscription/subscription.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Employer.name, schema: EmployerSchema },
      { name: EmployerOtp.name, schema: EmployerOtpSchema },
      { name: Employee.name, schema: EmployeeSchema },
    ]),
    AuthModule,
    SubscriptionModule,
  ],
  providers: [EmployerService],
  controllers: [EmployerController],
  exports: [EmployerService],
})
export class EmployerModule {}
