import { allocateAvailable } from './fefo';
import type { ProductBatch } from './schemas/product.schema';

const batch = (
  batchId: string,
  quantity: number,
  expiryDate: string | null,
): ProductBatch =>
  ({
    batchId,
    quantity,
    expiryDate: expiryDate ? new Date(expiryDate) : null,
  }) as ProductBatch;

const soldAt = new Date('2026-10-19T10:00:00Z');

describe('allocateAvailable', () => {
  it('takes unexpired stock closest expiry first', () => {
    const result = allocateAvailable(
      [batch('late', 5, '2027-06-01'), batch('soon', 2, '2026-12-01')],
      4,
      soldAt,
    );

    expect(result.allocations.map((a) => [a.batchId, a.quantity])).toEqual([
      ['soon', 2],
      ['late', 2],
    ]);
    expect(result.expired).toBe(0);
    expect(result.shortfall).toBe(0);
  });

  it('falls back to expired stock and reports it', () => {
    const result = allocateAvailable(
      [batch('good', 1, '2027-01-01'), batch('old', 3, '2026-09-01')],
      3,
      soldAt,
    );

    expect(result.allocations.map((a) => [a.batchId, a.quantity])).toEqual([
      ['good', 1],
      ['old', 2],
    ]);
    expect(result.expired).toBe(2);
    expect(result.shortfall).toBe(0);
  });

  it('reports what the stock record does not hold', () => {
    const result = allocateAvailable([batch('only', 2, null)], 5, soldAt);

    expect(result.allocations).toHaveLength(1);
    expect(result.shortfall).toBe(3);
  });

  it('judges expiry by when the sale was made, not now', () => {
    // Expired on 2026-10-20, a day after the sale
    const result = allocateAvailable([batch('b', 2, '2026-10-20')], 2, soldAt);

    expect(result.expired).toBe(0);
  });
});
