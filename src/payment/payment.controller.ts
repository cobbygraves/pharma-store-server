import { Controller, Post, Body, Req, UseGuards, HttpCode } from '@nestjs/common';
import type { Request } from 'express';
import { PaymentService } from './payment.service';
import { VerifyPaymentDto } from './dto/payment.dto';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async verifyPayment(@Body() dto: VerifyPaymentDto, @Req() req: Request) {
    const user = req.user as any;
    return this.paymentService.verifyAndActivate(user.id, dto);
  }
}
