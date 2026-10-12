import type { ProductBatch } from './schemas/product.schema';

export interface BatchAllocation {
  batchId: string;
  batchNo?: string;
  expiryDate: Date | null;
  quantity: number;
}

const isExpired = (batch: ProductBatch, now: Date) =>
  batch.expiryDate !== null && new Date(batch.expiryDate) <= now;

/**
 * Batches that may be sold, in the order they must leave the shelf (FEFO):
 * stock with no recorded expiry first, as it predates batch tracking and is
 * the oldest, then earliest expiry first. Expired batches are never sellable.
 */
export function sellableBatches(batches: ProductBatch[], now: Date) {
  return batches
    .filter((batch) => batch.quantity > 0 && !isExpired(batch, now))
    .sort((a, b) => {
      if (!a.expiryDate) return -1;
      if (!b.expiryDate) return 1;
      return (
        new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
      );
    });
}

export function sellableQuantity(batches: ProductBatch[], now: Date) {
  return sellableBatches(batches, now).reduce((sum, b) => sum + b.quantity, 0);
}

/**
 * Picks which batches a sale of `quantity` units comes from, closest expiry
 * first. Returns null when there is not enough unexpired stock.
 */
export function allocateFefo(
  batches: ProductBatch[],
  quantity: number,
  now: Date,
): BatchAllocation[] | null {
  const allocations: BatchAllocation[] = [];
  let remaining = quantity;

  for (const batch of sellableBatches(batches, now)) {
    if (remaining === 0) break;
    const taken = Math.min(batch.quantity, remaining);
    allocations.push({
      batchId: batch.batchId,
      batchNo: batch.batchNo,
      expiryDate: batch.expiryDate,
      quantity: taken,
    });
    remaining -= taken;
  }

  return remaining === 0 ? allocations : null;
}
