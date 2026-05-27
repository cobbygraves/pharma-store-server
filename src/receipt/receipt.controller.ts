import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import { EmployeeStatusGuard } from '../authentication/guards/employee-status.guard';
import { ReceiptService } from './receipt.service';
import { CreateReceiptDto } from './dto/receipt.dto';
import { ShopReceiptFilterDto } from './dto/receipt.dto';

@Controller('receipt')
export class ReceiptController {
  constructor(private readonly receiptService: ReceiptService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseGuards(EmployeeStatusGuard)
  @HttpCode(201)
  async createReceipt(
    @Body() createReceiptDto: CreateReceiptDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    const receipt = await this.receiptService.createReceipt(
      createReceiptDto,
      user.id,
      user.shopId,
    );

    return {
      message: 'Receipt created successfully',
      data: receipt,
    };
  }

  @Post('filter')
  @HttpCode(HttpStatus.OK)
  async getReceipts(@Body() filterDto: ShopReceiptFilterDto) {
    return this.receiptService.getReceipts(filterDto);
  }

  @Get(':receiptId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async getReceiptDetails(@Param('receiptId') receiptId: string) {
    const receipt = await this.receiptService.getReceiptById(receiptId);
    return {
      message: 'Receipt details fetched successfully',
      data: receipt,
    };
  }
}
