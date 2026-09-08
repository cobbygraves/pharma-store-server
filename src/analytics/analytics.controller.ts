import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AnalyticsService } from './analytics.service';
import { EmployerAnalyticsDto } from './dto/analytics.dto';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Post('employer')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(200)
  async getEmployerAnalytics(
    @Body() analyticsDto: EmployerAnalyticsDto,
    @Req() req: Request,
  ) {
    // The employer id comes off the verified token, never the body — the
    // figures below are the whole business's takings.
    const user = req.user as { id: string };
    const result = await this.analyticsService.getEmployerAnalytics(
      user.id,
      analyticsDto,
    );

    return {
      message: 'Analytics fetched successfully',
      data: result,
    };
  }
}
