import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Req,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { NotificationService } from './notification.service';
import {
  CreateNotificationDto,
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

  @Post('expo-token')
  @UseGuards(JwtAuthGuard)
  async upsertExpoToken(@Body() dto: UpsertExpoTokenDto, @Req() req: Request) {
    const user = req.user as any;
    return this.notificationService.createUpdateExpoToken(user.id, dto);
  }

  @Get('expo-token')
  @UseGuards(JwtAuthGuard)
  async getExpoToken(@Req() req: Request) {
    const user = req.user as any;
    return this.notificationService.getExpoToken(user.id);
  }
}
