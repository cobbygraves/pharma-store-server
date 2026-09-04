import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Transaction, TransactionType } from './schemas/transaction.schema';
import {
  CreateTransactionDto,
  DashboardTransactionDto,
  EmployerTransactionFilterDto,
  ShopTransactionFilterDto,
} from './dto/transaction.dto';
import { Shop } from '../shop/schemas/shop.schema';
import { Employee } from '../employee/schemas/employee.schema';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class TransactionService {
  constructor(
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
    private eventEmitter: EventEmitter2,
  ) {}

  async createTransaction(
    transactionDto: CreateTransactionDto,
    employeeId: string,
    shopId: string,
  ) {
    const shop = await this.shopModel.findOne({ id: shopId });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    const employee = await this.employeeModel.findOne({ id: employeeId });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const newTransaction = new this.transactionModel({
      id: randomUUID(),
      description: transactionDto.description ?? 'Daily sales',
      type: transactionDto.type,
      amount: transactionDto.amount,
      employeeId,
      employerId: shop.employerId,
      shopId,
      shop: { name: shop.name },
      employee: { username: employee.username },
    });

    await newTransaction.save();
    this.eventEmitter.emit('transaction.created', {
      employerId: shop.employerId,
    });
    return newTransaction;
  }

  // startDate/endDate are optional on the filter DTOs, but every range query
  // below needs both, so resolve them in one place and reject unusable input.
  private resolveDateRange(startDate?: string, endDate?: string) {
    const start = new Date(startDate ?? '');
    const end = new Date(endDate ?? '');

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    return { start, end };
  }

  async getTransactionsByShop(filterDto: ShopTransactionFilterDto) {
    const {
      shopId,
      employeeId,
      startDate,
      endDate,
      type,
      currentPage = 1,
      limit = 10,
    } = filterDto;
    let transactions: Transaction[] = [];

    const { start, end } = this.resolveDateRange(startDate, endDate);

    const typeFilter = type ? { type } : {};
    const skip = (currentPage - 1) * limit;
    const baseQuery = employeeId
      ? { employeeId, createdAt: { $gte: start, $lte: end }, ...typeFilter }
      : { shopId, createdAt: { $gte: start, $lte: end }, ...typeFilter };

    const [total, data] = await Promise.all([
      this.transactionModel.countDocuments(baseQuery),
      this.transactionModel
        .find(baseQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    transactions = data;

    return { transactions, total, currentPage, limit };
  }

  async getTransactionsByEmployee(employeeId: string) {
    const transactions = await this.transactionModel
      .find({ employeeId })
      .sort({ createdAt: -1 })
      .lean();
    return transactions;
  }

  async getTransactions() {
    const transactions = await this.transactionModel
      .find({})
      .sort({ createdAt: -1 })
      .lean();
    return transactions;
  }

  async getTransactionsByEmployer(filterDto: EmployerTransactionFilterDto) {
    const {
      shopId,
      employerId,
      startDate,
      endDate,
      type,
      currentPage = 1,
      limit = 10,
    } = filterDto;
    let transactions: Transaction[] = [];

    const { start, end } = this.resolveDateRange(startDate, endDate);

    const typeFilter = type ? { type } : {};
    const skip = (currentPage - 1) * limit;
    const baseQuery = shopId
      ? { shopId, createdAt: { $gte: start, $lte: end }, ...typeFilter }
      : { employerId, createdAt: { $gte: start, $lte: end }, ...typeFilter };

    const [total, data] = await Promise.all([
      this.transactionModel.countDocuments(baseQuery),
      this.transactionModel
        .find(baseQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    transactions = data;

    return { transactions, total, currentPage, limit };
  }

  async getDashboardTransactions(dashboardDto: DashboardTransactionDto) {
    const {
      shopId,
      startDate,
      endDate,
      employerId,
      currentPage = 1,
      limit = 10,
    } = dashboardDto;
    let transactions: Transaction[] = [];

    const { start, end } = this.resolveDateRange(startDate, endDate);

    const baseQuery = shopId
      ? { shopId, employerId, createdAt: { $gte: start, $lte: end } }
      : { employerId, createdAt: { $gte: start, $lte: end } };

    const skip = (currentPage - 1) * limit;
    const [total, data, totals] = await Promise.all([
      this.transactionModel.countDocuments(baseQuery),
      this.transactionModel
        .find(baseQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      // Totals must cover every transaction in range, not just the page of
      // `limit` documents returned above, so they are aggregated in the database.
      this.transactionModel.aggregate<{ _id: TransactionType; total: number }>([
        { $match: baseQuery },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
    ]);
    transactions = data;

    const sumFor = (type: TransactionType) =>
      totals.find((entry) => entry._id === type)?.total ?? 0;

    const totalIncome = sumFor(TransactionType.INCOME);
    const totalExpense = sumFor(TransactionType.EXPENSE);

    return {
      transactions,
      totalIncome,
      totalExpense,
      total,
      currentPage,
      limit,
    };
  }
}
