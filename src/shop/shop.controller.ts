import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { ShopService } from './shop.service';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import {
  CreateShopDto,
  DeviceDto,
  RegisterDeviceDto,
  UpdateShopDto,
} from './dto/shop.dto';
import { AuthUser, OfflineSellingService } from './offline-selling.service';
import { EmployeeStatusGuard } from '../authentication/guards/employee-status.guard';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';

@Controller('shop')
export class ShopController {
  constructor(
    private shopService: ShopService,
    private offlineSellingService: OfflineSellingService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createShop(@Body() createShopDto: CreateShopDto, @Req() req: Request) {
    const user = req.user as any;
    return this.shopService.createShop(createShopDto, user.id);
  }

  @Get()
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async getShops(@Req() req: Request) {
    const user = req.user as any;
    return this.shopService.getShops(user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async getShop(@Param('id') id: string, @Req() req: Request) {
    return this.shopService.getShop(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async updateShop(
    @Param('id') id: string,
    @Body() updateShopDto: UpdateShopDto,
    @Req() req: Request,
  ) {
    return this.shopService.updateShop(id, updateShopDto);
  }

  @Post(':id/devices')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async registerDevice(
    @Param('id') id: string,
    @Body() dto: RegisterDeviceDto,
    @Req() req: Request,
  ) {
    return this.offlineSellingService.registerDevice(
      id,
      req.user as AuthUser,
      dto,
    );
  }

  @Post(':id/offline-permission')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async renewOfflinePermission(
    @Param('id') id: string,
    @Body() dto: DeviceDto,
    @Req() req: Request,
  ) {
    return this.offlineSellingService.renew(id, req.user as AuthUser, dto);
  }
}
