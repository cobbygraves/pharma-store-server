import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { SubscriptionService } from '../../subscription/subscription.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Employee } from '../../employee/schemas/employee.schema';
import { SubscriptionExpiredException } from '../exceptions/subscription-expired.exception';

@Injectable()
export class EmployerSubscriptionGuard implements CanActivate {
  constructor(
    private subscriptionService: SubscriptionService,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    const employee = await this.employeeModel.findOne({ id: user.id });
    if (!employee) return false;

    const hasAccess = await this.subscriptionService.checkAccess(employee.employerId);
    if (!hasAccess) {
      throw new SubscriptionExpiredException(
        'Service unavailable. Your employer subscription has expired.',
      );
    }

    return true;
  }
}
