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
    const accessToken =
      request.cookies?.accessToken ||
      request.headers?.authorization?.replace('Bearer ', '');

    if (!accessToken) {
      throw new UnauthorizedException('Access token is missing');
    }

    // Check if token is blacklisted
    if (this.authService.isTokenBlacklisted(accessToken)) {
      throw new UnauthorizedException('Token has been invalidated');
    }

    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Check if user is an employee and if they're disabled
    if (decoded.role === 'EMPLOYEE') {
      const employee = await this.employeeModel.findOne({ id: decoded.id });

      if (!employee) {
        throw new UnauthorizedException('Employee not found');
      }

      // Check if employee is disabled
      if (!employee.isActive) {
        throw new ForbiddenException('Employee account is disabled');
      }
    }

    // Attach user to request
    request.user = decoded;
    return true;
  }
}
