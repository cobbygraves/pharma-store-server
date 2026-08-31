import {
  Controller,
  Post,
  Body,
  Req,
  Headers,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import type { Request } from 'express';
import { PaymentService } from './payment.service';
import { InitializePaymentDto, VerifyPaymentDto } from './dto/payment.dto';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';

/** express.json() in main.ts stashes the untouched bytes for the webhook. */
type RawBodyRequest = Request & { rawBody?: Buffer };

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  /**
   * Step one of a subscription purchase. Returns the reference and amount the
   * checkout must be opened with; both are recorded server-side first.
   */
  @Post('initialize')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async initialize(@Body() dto: InitializePaymentDto, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.paymentService.initialize(user.id, dto.plan);
  }

  /**
   * Step two, best-effort: the client reporting that checkout finished, which
   * activates the plan without waiting for the webhook. Safe to lose — the
   * webhook settles the same payment.
   */
  @Post('verify')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async verifyPayment(@Body() dto: VerifyPaymentDto, @Req() req: Request) {
    const user = req.user as { id: string };
    return this.paymentService.verifyAndActivate(user.id, dto.reference);
  }

  /**
   * Paystack calls this. Deliberately unauthenticated — there is no user
   * session behind it — and trusted only because the body is checked against
   * the HMAC in `x-paystack-signature` using the account secret key.
   *
   * Point the webhook URL on the Paystack dashboard at POST /payment/webhook.
   */
  @Post('webhook')
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest,
    @Headers('x-paystack-signature') signature: string,
  ) {
    return this.paymentService.handleWebhook(req.rawBody, signature);
  }
}
