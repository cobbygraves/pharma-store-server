import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { SubscriptionService } from '../../subscription/subscription.service';
import { SubscriptionExpiredException } from '../exceptions/subscription-expired.exception';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private subscriptionService: SubscriptionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as {
      id: string;
      role?: string;
      employerId?: string;
    };

    // Some guarded routes are shared with employees (a shop's transactions), and
    // an employee holds no subscription of their own — their employer's counts.
    // Checking the employee's id here always failed and signed them out.
    const isEmployee = user.role === 'EMPLOYEE';
    const employerId = isEmployee ? user.employerId : user.id;

    const hasAccess =
      !!employerId && (await this.subscriptionService.checkAccess(employerId));
    if (!hasAccess) {
      throw new SubscriptionExpiredException(
        isEmployee
          ? 'Service unavailable. Your employer subscription has expired.'
          : 'Your subscription has expired. Please subscribe to continue.',
      );
    }

    return true;
  }
}
