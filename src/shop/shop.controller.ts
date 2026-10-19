import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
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
  OfflineTillDeviceDto,
  RegisterDeviceDto,
  UpdateShopDto,
} from './dto/shop.dto';
import { AuthUser, OfflineTillService } from './offline-till.service';
import { EmployeeStatusGuard } from '../authentication/guards/employee-status.guard';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';

@Controller('shop')
export class ShopController {
  constructor(
    private shopService: ShopService,
    private offlineTillService: OfflineTillService,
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
    return this.offlineTillService.registerDevice(
      id,
      req.user as AuthUser,
      dto,
    );
  }

  @Get(':id/devices')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async getDevices(@Param('id') id: string, @Req() req: Request) {
    return this.offlineTillService.getDevices(id, req.user as AuthUser);
  }

  @Put(':id/offline-till')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async assignOfflineTill(
    @Param('id') id: string,
    @Body() dto: OfflineTillDeviceDto,
    @Req() req: Request,
  ) {
    return this.offlineTillService.assign(id, req.user as AuthUser, dto);
  }

  @Delete(':id/offline-till')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async removeOfflineTill(@Param('id') id: string, @Req() req: Request) {
    return this.offlineTillService.remove(id, req.user as AuthUser);
  }

  @Post(':id/offline-till/renew')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async renewOfflineTill(
    @Param('id') id: string,
    @Body() dto: OfflineTillDeviceDto,
    @Req() req: Request,
  ) {
    return this.offlineTillService.renew(id, req.user as AuthUser, dto);
  }
}
