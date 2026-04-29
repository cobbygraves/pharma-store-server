import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import type { Request } from 'express';
import { SubscriptionService } from './subscription.service';
import { CreateSubscriptionDto } from './dto/subscription.dto';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import { Employer } from '../employer/schemas/employer.schema';

@Controller('subscription')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get('plans')
  getPlans() {
    return { data: this.subscriptionService.getPlanPricing() };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async subscribe(@Body() dto: CreateSubscriptionDto, @Req() req: Request) {
    const user = req.user as Employer;
    return this.subscriptionService.subscribe(user.id, dto);
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  async getStatus(@Req() req: Request) {
    const user = req.user as any;
    return this.subscriptionService.getStatus(user.id);
  }
}
