import { HttpException, HttpStatus } from '@nestjs/common';

/** Machine-readable reason the clients key their "billing-only" state on. */
export const SUBSCRIPTION_EXPIRED = 'SUBSCRIPTION_EXPIRED';

/**
 * A lapsed subscription, kept apart from 401/403 on purpose: the clients treat
 * those as a dead session and sign the user out, which left an expired employer
 * bounced back to sign-in before they could reach the page that renews the plan.
 * 402 means "signed in, but this needs paying for", so the session survives and
 * the employer is steered to /subscription instead.
 */
export class SubscriptionExpiredException extends HttpException {
  constructor(message: string) {
    super({ message, code: SUBSCRIPTION_EXPIRED }, HttpStatus.PAYMENT_REQUIRED);
  }
}
