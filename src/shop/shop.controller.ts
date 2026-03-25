import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  Req,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { ShopService } from './shop.service';
import { AuthService } from 'src/authentication/auth/auth.service';
import { CreateShopDto, UpdateShopDto } from './dto/shop.dto';

@Controller('shop')
export class ShopController {
  constructor(
    private shopService: ShopService,
    private authService: AuthService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createShop(@Body() createShopDto: CreateShopDto, @Req() req: Request) {
    const { accessToken } = req.cookies;
    if (!accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    return this.shopService.createShop(createShopDto, decoded.id);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getShops(@Req() req: Request) {
    const { accessToken } = req.cookies;
    if (!accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    return this.shopService.getShops(decoded.id);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getShop(@Param('id') id: string, @Req() req: Request) {
    const { accessToken } = req.cookies;

    if (!accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    return this.shopService.getShop(id);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async updateShop(
    @Param('id') id: string,
    @Body() updateShopDto: UpdateShopDto,
    @Req() req: Request,
  ) {
    const { accessToken } = req.cookies;
    if (!accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    return this.shopService.updateShop(id, updateShopDto);
  }
}
