import {
  Controller,
  Get,
  Post,
  Delete,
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
import { PaymentRequestService } from './payment-request.service';
import { CreatePaymentRequestDto } from './dto/payment-request.dto';

@Controller('payment-request')
export class PaymentRequestController {
  constructor(private readonly paymentRequestService: PaymentRequestService) {}

  @Post()
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.CREATED)
  async createPaymentRequest(
    @Body() createPaymentRequestDto: CreatePaymentRequestDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    const paymentRequest =
      await this.paymentRequestService.createPaymentRequest(
        createPaymentRequestDto,
        user.id,
        user.shopId,
      );

    return {
      message: 'Payment request created successfully',
      data: paymentRequest,
    };
  }

  // Must stay above @Get(':id') — Nest matches routes in declaration order.
  @Get('shop/:shopId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async getPaymentRequestsByShop(@Param('shopId') shopId: string) {
    return this.paymentRequestService.getPaymentRequestsByShop(shopId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async getPaymentRequest(@Param('id') id: string) {
    return this.paymentRequestService.getPaymentRequest(id);
  }

  @Delete(':id/authorize')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async authorizePaymentRequest(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.paymentRequestService.authorizePaymentRequest(id, user.id);
  }

  // Rejected rather than paid — no receipt, no stock movement.
  @Delete(':id/decline')
  @UseGuards(JwtAuthGuard, EmployeeStatusGuard)
  @HttpCode(HttpStatus.OK)
  async declinePaymentRequest(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as any;
    return this.paymentRequestService.declinePaymentRequest(id, user.id);
  }
}
