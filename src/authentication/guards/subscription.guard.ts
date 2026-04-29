import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { SubscriptionService } from '../../subscription/subscription.service';
import { Employer } from '@/src/employer/schemas/employer.schema';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private subscriptionService: SubscriptionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as Employer;

    const hasAccess = await this.subscriptionService.checkAccess(user.id);
    if (!hasAccess) {
      throw new ForbiddenException(
        'Your subscription has expired. Please subscribe to continue.',
      );
    }

    return true;
  }
}
