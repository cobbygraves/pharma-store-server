import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Transaction, TransactionType } from '../transaction/schemas/transaction.schema';
import { Receipt } from '../receipt/schemas/receipt.schema';
import { Shop } from '../shop/schemas/shop.schema';
import { AnalyticsPeriod, EmployerAnalyticsDto } from './dto/analytics.dto';

/** How many months back each period reaches. */
const PERIOD_MONTHS: Record<AnalyticsPeriod, number> = {
  [AnalyticsPeriod.THREE_MONTHS]: 3,
  [AnalyticsPeriod.SIX_MONTHS]: 6,
  [AnalyticsPeriod.ONE_YEAR]: 12,
};

const TOP_PRODUCT_LIMIT = 10;

interface TransactionBucket {
  _id: { type: TransactionType; month: string };
  total: number;
}

interface ProductBucket {
  _id: string;
  units: number;
  revenue: number;
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    @InjectModel(Receipt.name) private receiptModel: Model<Receipt>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
  ) {}

  /**
   * Steps back whole months without the end-of-month overflow the plain
   * `setMonth` has: naively subtracting 6 months from 31 August lands on
   * "31 February", which Date silently rolls forward into March. Clamping to
   * the target month's last day keeps a rolling window the length it claims.
   */
  private subtractMonths(from: Date, months: number) {
    const result = new Date(from);
    const targetDay = from.getDate();

    result.setDate(1);
    result.setMonth(result.getMonth() - months);

    const lastDayOfTargetMonth = new Date(
      result.getFullYear(),
      result.getMonth() + 1,
      0,
    ).getDate();

    result.setDate(Math.min(targetDay, lastDayOfTargetMonth));
    result.setHours(0, 0, 0, 0);
    return result;
  }

  /** `YYYY-MM`, matching what `$dateToString` emits for the grouped buckets. */
  private monthKey(date: Date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  /**
   * Every month the window touches, oldest first. The aggregation only returns
   * months that actually have transactions, so without this a quiet month would
   * be dropped from the series and the chart would draw a misleadingly
   * continuous line across the gap.
   */
  private monthsInRange(start: Date, end: Date) {
    const months: string[] = [];
    const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
    const limit = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));

    while (cursor <= limit) {
      months.push(this.monthKey(cursor));
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return months;
  }

  async getEmployerAnalytics(employerId: string, dto: EmployerAnalyticsDto) {
    const period = dto.period ?? AnalyticsPeriod.THREE_MONTHS;

    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const start = this.subtractMonths(end, PERIOD_MONTHS[period]);

    const shops = await this.shopModel
      .find({ employerId })
      .select('id name')
      .lean();
    const ownedShopIds = shops.map((shop) => shop.id);

    // Receipts carry no employerId, so shop ownership is the only thing
    // standing between one employer and another's product figures. Check it
    // here rather than trusting the id in the request body.
    if (dto.shopId && !ownedShopIds.includes(dto.shopId)) {
      throw new ForbiddenException('That shop does not belong to you');
    }

    const shopIds = dto.shopId ? [dto.shopId] : ownedShopIds;
    const range = { $gte: start, $lte: end };

    // An employer with no shops has nothing to aggregate, and `$in: []` would
    // scan both collections only to match nothing.
    if (shopIds.length === 0) {
      return {
        period,
        startDate: start,
        endDate: end,
        totals: { sales: 0, expenses: 0, profit: 0 },
        series: this.monthsInRange(start, end).map((month) => ({
          month,
          sales: 0,
          expenses: 0,
        })),
        topProducts: [],
      };
    }

    const [transactionBuckets, productBuckets] = await Promise.all([
      this.transactionModel.aggregate<TransactionBucket>([
        { $match: { employerId, shopId: { $in: shopIds }, createdAt: range } },
        {
          $group: {
            _id: {
              type: '$type',
              month: {
                $dateToString: { format: '%Y-%m', date: '$createdAt' },
              },
            },
            total: { $sum: '$amount' },
          },
        },
      ]),
      // Line items live only on receipts, and only by product name — there is
      // no productId on them to group by.
      this.receiptModel.aggregate<ProductBucket>([
        { $match: { shopId: { $in: shopIds }, createdAt: range } },
        { $unwind: '$products' },
        {
          $group: {
            _id: '$products.name',
            units: { $sum: '$products.quantity' },
            revenue: {
              $sum: { $multiply: ['$products.quantity', '$products.price'] },
            },
          },
        },
        { $sort: { units: -1, revenue: -1 } },
        { $limit: TOP_PRODUCT_LIMIT },
      ]),
    ]);

    const salesByMonth = new Map<string, number>();
    const expensesByMonth = new Map<string, number>();
    let sales = 0;
    let expenses = 0;

    for (const bucket of transactionBuckets) {
      if (bucket._id.type === TransactionType.INCOME) {
        salesByMonth.set(bucket._id.month, bucket.total);
        sales += bucket.total;
      } else if (bucket._id.type === TransactionType.EXPENSE) {
        expensesByMonth.set(bucket._id.month, bucket.total);
        expenses += bucket.total;
      }
    }

    return {
      period,
      startDate: start,
      endDate: end,
      totals: { sales, expenses, profit: sales - expenses },
      series: this.monthsInRange(start, end).map((month) => ({
        month,
        sales: salesByMonth.get(month) ?? 0,
        expenses: expensesByMonth.get(month) ?? 0,
      })),
      topProducts: productBuckets.map((bucket) => ({
        name: bucket._id,
        units: bucket.units,
        revenue: bucket.revenue,
      })),
    };
  }
}
