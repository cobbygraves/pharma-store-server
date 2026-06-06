import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { Employee } from '../../employee/schemas/employee.schema';

@Injectable()
export class EmployeeStatusGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Check if user is an employee and if they're disabled
    if (request.user.role === 'EMPLOYEE') {
      const employee = await this.employeeModel.findOne({
        id: request.user.id,
      });

      if (!employee) {
        throw new UnauthorizedException('Employee not found');
      }

      // Check if employee is disabled
      if (!employee.isActive) {
        throw new ForbiddenException('Employee account is disabled');
      }
    }

    return true;
  }
}
