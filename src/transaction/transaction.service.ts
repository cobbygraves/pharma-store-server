import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Transaction } from './schemas/transaction.schema';
import {
  CreateTransactionDto,
  DashboardTransactionDto,
  EmployerTransactionFilterDto,
  ShopTransactionFilterDto,
} from './dto/transaction.dto';
import { Shop } from '../shop/schemas/shop.schema';
import { Employee } from '../employee/schemas/employee.schema';

@Injectable()
export class TransactionService {
  constructor(
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    @InjectModel(Shop.name) private shopModel: Model<Shop>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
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
      id: uuidv4(),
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
    return newTransaction;
  }

  async getTransactionsByShop(filterDto: ShopTransactionFilterDto) {
    const { shopId, employeeId, startDate, endDate, type } = filterDto;
    let transactions: Transaction[] = [];

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    const typeFilter = type ? { type } : {};

    if (employeeId) {
      transactions = await this.transactionModel
        .find({
          employeeId,
          createdAt: { $gte: start, $lte: end },
          ...typeFilter,
        })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      transactions = await this.transactionModel
        .find({
          shopId,
          createdAt: { $gte: start, $lte: end },
          ...typeFilter,
        })
        .sort({ createdAt: -1 })
        .lean();
    }

    return { transactions };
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
    const { shopId, employerId, startDate, endDate, type } = filterDto;
    let transactions: Transaction[] = [];

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    const typeFilter = type ? { type } : {};

    if (shopId) {
      transactions = await this.transactionModel
        .find({
          shopId,
          createdAt: { $gte: start, $lte: end },
          ...typeFilter,
        })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      transactions = await this.transactionModel
        .find({
          employerId,
          createdAt: { $gte: start, $lte: end },
          ...typeFilter,
        })
        .sort({ createdAt: -1 })
        .lean();
    }

    return { transactions };
  }

  async getDashboardTransactions(dashboardDto: DashboardTransactionDto) {
    const { shopId, date, employerId } = dashboardDto;
    let transactions: Transaction[] = [];

    const targetDate = new Date(date);
    if (isNaN(targetDate.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    const startOfMonth = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      1,
    );
    const endOfMonth = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );
    if (shopId) {
      transactions = await this.transactionModel
        .find({
          shopId,
          createdAt: { $gte: startOfMonth, $lte: endOfMonth },
        })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      transactions = await this.transactionModel
        .find({
          employerId,
          createdAt: { $gte: startOfMonth, $lte: endOfMonth },
        })
        .sort({ createdAt: -1 })
        .lean();
    }

    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach((transaction) => {
      if (transaction.type === 'INCOME') {
        totalIncome += transaction.amount;
      } else if (transaction.type === 'EXPENSE') {
        totalExpense += transaction.amount;
      }
    });

    return { transactions, totalIncome, totalExpense };
  }
}
