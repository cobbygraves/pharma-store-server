import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { SubscriptionService } from '../subscription/subscription.service';
import { SubscriptionPlan } from '../subscription/schemas/subscription.schema';
import { VerifyPaymentDto } from './dto/payment.dto';

@Injectable()
export class PaymentService {
  constructor(
    private configService: ConfigService,
    private subscriptionService: SubscriptionService,
  ) {}

  async verifyAndActivate(employerId: string, dto: VerifyPaymentDto) {
    const { reference, plan } = dto;

    // Verify payment with Paystack
    let paystackData: any;
    try {
      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${this.configService.get<string>('PAYSTACK_SECRET_KEY')}`,
          },
        },
      );
      paystackData = response.data;
    } catch (error) {
      throw new BadRequestException('Payment verification failed');
    }

    if (!paystackData.status || paystackData.data.status !== 'success') {
      throw new BadRequestException('Payment was not successful');
    }

    // Activate subscription
    try {
      const amountPaid = paystackData.data.amount / 100; // Paystack returns amount in kobo/pesewas
      return await this.subscriptionService.subscribe(employerId, {
        plan,
        amountPaid,
      });
    } catch (error) {
      throw new InternalServerErrorException(
        'Your payment was successful, but we couldn\'t activate your subscription, please contact support',
      );
    }
  }
}
