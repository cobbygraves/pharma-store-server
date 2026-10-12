import type { ExpiryAlertTier } from './schemas/product.schema';

const DAY_MS = 24 * 60 * 60 * 1000;

// Least to most urgent; a batch is alerted once per tier as it moves up
const TIERS: { tier: ExpiryAlertTier; days: number }[] = [
  { tier: 'D90', days: 90 },
  { tier: 'D30', days: 30 },
  { tier: 'D7', days: 7 },
  { tier: 'EXPIRED', days: 0 },
];

const severity = (tier: ExpiryAlertTier | null) =>
  tier === null ? -1 : TIERS.findIndex((t) => t.tier === tier);

/** Whole days until expiry; 0 or less means expired. */
export function daysUntil(expiryDate: Date, now: Date) {
  return Math.ceil((new Date(expiryDate).getTime() - now.getTime()) / DAY_MS);
}

/** The most urgent tier a batch has reached, or null if it is not yet due. */
export function expiryTier(
  expiryDate: Date,
  now: Date,
): ExpiryAlertTier | null {
  const days = daysUntil(expiryDate, now);
  let reached: ExpiryAlertTier | null = null;
  for (const { tier, days: limit } of TIERS) {
    if (days <= limit) reached = tier;
  }
  return reached;
}

/**
 * The tier to alert for, or null when the batch has already been alerted at
 * this tier (or a more urgent one). Batches that jump straight to a later tier
 * (e.g. stock received 5 days before expiry) skip the earlier alerts.
 */
export function dueExpiryAlert(
  expiryDate: Date,
  lastAlert: ExpiryAlertTier | null,
  now: Date,
): ExpiryAlertTier | null {
  const tier = expiryTier(expiryDate, now);
  return tier !== null && severity(tier) > severity(lastAlert) ? tier : null;
}
