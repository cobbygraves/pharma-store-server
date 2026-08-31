import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { SubscriptionService } from './subscription.service';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';

/**
 * Activation lives behind POST /payment/verify only. There used to be a plain
 * `POST /subscription` here that took `{ plan, amountPaid }` from the request
 * body and activated it, so any signed-in employer could grant themselves a
 * 12-month PREMIUM plan without paying. Nothing but that handler called
 * SubscriptionService.subscribe from the outside, so it is gone.
 */

@Controller('subscription')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get('plans')
  getPlans() {
    return { data: this.subscriptionService.getPlanPricing() };
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  async getStatus(@Req() req: Request) {
    const user = req.user as any;
    return this.subscriptionService.getStatus(user.id);
  }
}
