import {
  Injectable,
  Logger,
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
  ServiceUnavailableException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import axios from 'axios';
import {
  SubscriptionService,
  PLAN_CONFIG,
  BASE_MONTHLY_PRICE,
} from '../subscription/subscription.service';
import { SubscriptionPlan } from '../subscription/schemas/subscription.schema';
import { Employer } from '../employer/schemas/employer.schema';
import {
  PaymentTransaction,
  PaymentTransactionStatus,
} from './schemas/payment-transaction.schema';

/** Everything is billed in cedis; a transaction in any other currency is not ours. */
const EXPECTED_CURRENCY = 'GHS';

/** What Paystack accepts in a reference — alphanumerics plus "-", ".", "=". */
const VALID_REFERENCE = /^[a-zA-Z0-9.=-]+$/;

/** The shape both settlement paths reduce to before a plan is activated. */
interface ConfirmedCharge {
  status: string;
  amount: number;
  currency: string;
  customerEmail: string | null;
  paidAt: Date | null;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  /**
   * Namespaces every reference this app mints. One Paystack account serves more
   * than one application and an account has a single webhook URL, so that URL
   * points at a fan-out which routes each delivery on this prefix. It rides on
   * the reference rather than in `metadata` because the reference is the only
   * routing key that is minted server-side, recorded before checkout opens, and
   * present on every event type Paystack sends — metadata is attached by the
   * client, where the payer could edit it.
   */
  private readonly referencePrefix: string;

  constructor(
    private configService: ConfigService,
    private subscriptionService: SubscriptionService,
    @InjectModel(PaymentTransaction.name)
    private transactionModel: Model<PaymentTransaction>,
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
  ) {
    let prefix = this.configService
      .get<string>('PAYSTACK_REFERENCE_PREFIX')
      ?.trim();

    if (prefix && !VALID_REFERENCE.test(prefix)) {
      // Paystack rejects the checkout outright on a malformed reference, so a
      // bad prefix breaks every payment. Say so at boot, not at the first sale.
      this.logger.error(
        `Ignoring PAYSTACK_REFERENCE_PREFIX "${prefix}": a reference allows only letters, digits, "-", "." and "="`,
      );
      prefix = undefined;
    }

    // `sub` is what this app issued before the fan-out existed, so a deployment
    // that sets nothing keeps minting references the webhook already knows.
    this.referencePrefix = prefix || 'sub';
  }

  private get secretKey() {
    return this.configService.get<string>('PAYSTACK_SECRET_KEY') ?? '';
  }

  /** The plan price in minor units, so amounts are compared as integers. */
  private expectedAmountMinor(plan: SubscriptionPlan) {
    const { months, discount } = PLAN_CONFIG[plan];
    return Math.round(BASE_MONTHLY_PRICE * months * (1 - discount) * 100);
  }

  /**
   * Quotes a plan and issues the reference the checkout must use. Called before
   * the Paystack sheet opens, so the price, the plan and the payer are all
   * settled server-side rather than asserted by the client afterwards.
   */
  async initialize(employerId: string, plan: SubscriptionPlan) {
    if (!Object.prototype.hasOwnProperty.call(PLAN_CONFIG, plan)) {
      throw new BadRequestException('Unknown subscription plan');
    }

    const employer = await this.employerModel
      .findOne({ id: employerId })
      .lean<{ email?: string | null }>();
    const email = employer?.email?.trim().toLowerCase();

    if (!email) {
      throw new BadRequestException(
        'Add an email address to your account before subscribing',
      );
    }

    const expectedAmount = this.expectedAmountMinor(plan);
    // Only characters Paystack allows, and unique without a round trip to them.
    // The leading prefix is what the shared account's webhook fan-out routes on.
    const reference = `${this.referencePrefix}-${Date.now()}-${randomBytes(8).toString('hex')}`;

    await this.transactionModel.create({
      reference,
      employerId,
      plan,
      status: PaymentTransactionStatus.PENDING,
      expectedAmount,
      currency: EXPECTED_CURRENCY,
      customerEmail: email,
    });

    this.logger.log(
      `Issued ${reference} for employer ${employerId}: ${plan}, ${expectedAmount} minor ${EXPECTED_CURRENCY}`,
    );

    return {
      data: {
        reference,
        email,
        plan,
        /** Minor units, as Paystack wants them. */
        amount: expectedAmount,
        currency: EXPECTED_CURRENCY,
      },
    };
  }

  /**
   * The client callback path: the browser or app reports that the payment went
   * through. Nothing it says is trusted — the reference is looked up and the
   * charge re-read from Paystack.
   */
  async verifyAndActivate(employerId: string, reference: string) {
    if (!reference || !VALID_REFERENCE.test(reference)) {
      throw new BadRequestException('Invalid payment reference');
    }

    const row = await this.transactionModel.findOne({ reference });
    if (!row) {
      throw new BadRequestException(
        'This payment reference was not issued for a subscription',
      );
    }
    if (row.employerId !== employerId) {
      this.logger.warn(
        `Employer ${employerId} tried to redeem ${reference}, issued to ${row.employerId}`,
      );
      throw new ForbiddenException(
        'This payment belongs to a different account',
      );
    }
    if (row.status === PaymentTransactionStatus.CONSUMED) {
      // The webhook almost certainly got here first. That is a success, not a
      // conflict — the customer is subscribed either way.
      return this.currentSubscription(employerId);
    }

    let body: any;
    try {
      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: { Authorization: `Bearer ${this.secretKey}` },
          timeout: 15000,
        },
      );
      body = response.data;
    } catch (error: any) {
      const detail = error?.response?.data ?? error?.message;
      this.logger.error(
        `Paystack verify failed for ${reference}: ${JSON.stringify(detail)}`,
      );
      // Their card may already be charged, so this must not read as a decline.
      // The webhook still settles it even if the customer gives up here.
      throw new ServiceUnavailableException(
        `We could not reach Paystack to confirm your payment. If you were charged, your plan will activate shortly — reference ${reference}`,
      );
    }

    const tx = body?.data;
    if (!body?.status || !tx) {
      throw new BadRequestException('Payment could not be confirmed');
    }

    return this.settle(reference, this.toConfirmedCharge(tx), 'callback');
  }

  /**
   * The webhook path, and the reason a payment is no longer lost when the
   * customer closes the app before the callback runs. The signature check makes
   * the payload itself trustworthy, so it is used directly rather than costing
   * another round trip — Paystack wants a prompt 200 and retries otherwise.
   */
  async handleWebhook(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ) {
    if (!this.verifySignature(rawBody, signature)) {
      this.logger.warn('Rejected a webhook with a bad or missing signature');
      throw new UnauthorizedException('Invalid signature');
    }

    let event: any;
    try {
      event = JSON.parse((rawBody as Buffer).toString('utf8'));
    } catch {
      throw new BadRequestException('Malformed webhook payload');
    }

    if (event?.event !== 'charge.success') {
      // Everything else (transfers, refunds, invoices) is acknowledged and
      // ignored; a non-200 would make Paystack retry it for hours.
      return { received: true };
    }

    const tx = event.data ?? {};
    const reference = String(tx.reference ?? '');

    if (!reference || !VALID_REFERENCE.test(reference)) {
      return { received: true };
    }

    const row = await this.transactionModel.findOne({ reference });
    if (!row) {
      // A charge from some other integration on the same Paystack account.
      this.logger.log(`Webhook for unknown reference ${reference} — ignoring`);
      return { received: true };
    }
    if (row.status === PaymentTransactionStatus.CONSUMED) {
      return { received: true };
    }

    try {
      await this.settle(reference, this.toConfirmedCharge(tx), 'webhook');
    } catch (error) {
      // Acknowledge anyway: a charge we reject (wrong amount, wrong currency)
      // is logged inside settle() and must not be redelivered indefinitely.
      this.logger.error(
        `Webhook could not settle ${reference}: ${String(error)}`,
      );
    }

    return { received: true };
  }

  /** Normalises a Paystack transaction object from either source. */
  private toConfirmedCharge(tx: any): ConfirmedCharge {
    return {
      status: tx.status,
      amount: Number(tx.amount),
      currency: tx.currency,
      customerEmail: tx.customer?.email
        ? String(tx.customer.email).toLowerCase()
        : null,
      paidAt: tx.paid_at ? new Date(tx.paid_at) : null,
    };
  }

  /** Constant-time comparison of the `x-paystack-signature` HMAC. */
  private verifySignature(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ) {
    if (!rawBody || !signature || !this.secretKey) return false;

    const expected = createHmac('sha512', this.secretKey)
      .update(rawBody)
      .digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /**
   * Validates a confirmed charge against what was quoted, then activates the
   * plan. The PENDING -> CONSUMED update is the lock: whichever of the webhook
   * and the client callback arrives second finds nothing left to claim.
   */
  private async settle(
    reference: string,
    charge: ConfirmedCharge,
    via: 'webhook' | 'callback',
  ) {
    const row = await this.transactionModel.findOne({ reference });
    if (!row) throw new BadRequestException('Unknown payment reference');

    if (charge.status !== 'success') {
      throw new BadRequestException('Payment was not successful');
    }
    if (charge.currency !== EXPECTED_CURRENCY) {
      this.logger.warn(
        `Rejected ${reference}: currency ${charge.currency}, expected ${EXPECTED_CURRENCY}`,
      );
      throw new BadRequestException(
        'Payment was made in an unsupported currency',
      );
    }
    if (!Number.isFinite(charge.amount) || charge.amount < row.expectedAmount) {
      this.logger.warn(
        `Rejected ${reference}: paid ${charge.amount}, quoted ${row.expectedAmount}`,
      );
      throw new BadRequestException(
        `The amount paid does not cover the ${row.plan} plan`,
      );
    }

    const claimed = await this.transactionModel.findOneAndUpdate(
      { reference, status: PaymentTransactionStatus.PENDING },
      {
        status: PaymentTransactionStatus.CONSUMED,
        paidAmount: charge.amount,
        customerEmail: charge.customerEmail ?? row.customerEmail,
        paidAt: charge.paidAt,
        settledVia: via,
      },
      { new: true },
    );

    if (!claimed) {
      // The other path won the race and has already activated it.
      return this.currentSubscription(row.employerId);
    }

    try {
      const result = await this.subscriptionService.subscribe(row.employerId, {
        plan: claimed.plan as SubscriptionPlan,
        amountPaid: charge.amount / 100,
      });
      this.logger.log(
        `Activated ${claimed.plan} for employer ${row.employerId} via ${via} (${reference})`,
      );
      return result;
    } catch (error) {
      // Hand the claim back so the other path, or a retry, can finish the job.
      await this.transactionModel
        .updateOne(
          { reference },
          { status: PaymentTransactionStatus.PENDING, settledVia: null },
        )
        .catch(() => null);

      this.logger.error(
        `Activation failed for ${reference} (employer ${row.employerId}): ${String(error)}`,
      );
      throw new InternalServerErrorException(
        `Your payment was successful, but we could not activate your subscription. Please contact support with reference ${reference}`,
      );
    }
  }

  /** Mirrors the shape of a fresh activation for an already-settled payment. */
  private async currentSubscription(employerId: string) {
    const { data } = await this.subscriptionService.getStatus(employerId);
    return { message: 'Subscription activated successfully', data };
  }
}
