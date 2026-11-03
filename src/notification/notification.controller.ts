import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { NotificationService } from './notification.service';
import {
  CreateNotificationDto,
  RemoveExpoTokenDto,
  UpsertExpoTokenDto,
} from './dto/notification.dto';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import { AuthService } from '../authentication/auth/auth.service';

@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly authService: AuthService,
  ) {}

  @Get('employer/:employerId')
  async getNotificationsByEmployerId(@Param('employerId') employerId: string) {
    return this.notificationService.getNotificationsByEmployerId(employerId);
  }

  @Post()
  async create(@Body() createNotificationDto: CreateNotificationDto) {
    return this.notificationService.create(createNotificationDto);
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string) {
    return this.notificationService.markAsRead(id);
  }

  // Employees get the alerts about selling; employers get the ones about
  // transactions and their subscription
  @Post('expo-token')
  @UseGuards(JwtAuthGuard)
  async upsertExpoToken(@Body() dto: UpsertExpoTokenDto, @Req() req: Request) {
    const user = req.user as any;
    const role = user.role === 'EMPLOYEE' ? 'EMPLOYEE' : 'EMPLOYER';
    return this.notificationService.createUpdateExpoToken(user.id, role, dto);
  }

  @Delete('expo-token')
  @UseGuards(JwtAuthGuard)
  async removeExpoToken(@Body() dto: RemoveExpoTokenDto, @Req() req: Request) {
    const user = req.user as any;
    await this.notificationService.removeExpoToken(user.id, dto.token);
    return { message: 'Push token removed' };
  }

  @Get('expo-token')
  @UseGuards(JwtAuthGuard)
  async getExpoTokens(@Req() req: Request) {
    const user = req.user as any;
    return this.notificationService.getExpoTokens(user.id);
  }
}
