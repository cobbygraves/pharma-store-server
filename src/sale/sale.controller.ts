import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import { EmployeeStatusGuard } from '../authentication/guards/employee-status.guard';
import { SaleService } from './sale.service';
import { CreateSaleDto } from './dto/sale.dto';

@Controller('sale')
export class SaleController {
  constructor(private readonly saleService: SaleService) {}

  @Post()
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.CREATED)
  async createSale(@Body() createSaleDto: CreateSaleDto, @Req() req: Request) {
    const user = req.user as { id: string; shopId: string };
    return this.saleService.createSale(createSaleDto, user.id, user.shopId);
  }
}
