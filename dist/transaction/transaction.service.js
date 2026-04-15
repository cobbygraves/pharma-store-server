"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const uuid_1 = require("uuid");
const transaction_schema_1 = require("./schemas/transaction.schema");
const shop_schema_1 = require("../shop/schemas/shop.schema");
const employee_schema_1 = require("../employee/schemas/employee.schema");
let TransactionService = class TransactionService {
    transactionModel;
    shopModel;
    employeeModel;
    constructor(transactionModel, shopModel, employeeModel) {
        this.transactionModel = transactionModel;
        this.shopModel = shopModel;
        this.employeeModel = employeeModel;
    }
    async createTransaction(transactionDto, employeeId, shopId) {
        const shop = await this.shopModel.findOne({ id: shopId });
        if (!shop) {
            throw new common_1.NotFoundException('Shop not found');
        }
        const employee = await this.employeeModel.findOne({ id: employeeId });
        if (!employee) {
            throw new common_1.NotFoundException('Employee not found');
        }
        const newTransaction = new this.transactionModel({
            id: (0, uuid_1.v4)(),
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
    async getTransactionsByShop(shopId) {
        const transactions = await this.transactionModel
            .find({ shopId })
            .sort({ createdAt: -1 })
            .lean();
        return transactions;
    }
    async getTransactionsByEmployee(employeeId) {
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
    async getTransactionsByEmployer(employerId) {
        const transactions = await this.transactionModel
            .find({ employerId })
            .sort({ createdAt: -1 })
            .lean();
        return transactions;
    }
    async getDashboardTransactions(dashboardDto) {
        const { shopId, date, employerId } = dashboardDto;
        let transactions = [];
        const targetDate = new Date(date);
        if (isNaN(targetDate.getTime())) {
            throw new common_1.BadRequestException('Invalid date format');
        }
        const startOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
        const endOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0, 23, 59, 59, 999);
        if (shopId) {
            transactions = await this.transactionModel
                .find({
                shopId,
                createdAt: { $gte: startOfMonth, $lte: endOfMonth },
            })
                .sort({ createdAt: -1 })
                .lean();
        }
        else {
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
            }
            else if (transaction.type === 'EXPENSE') {
                totalExpense += transaction.amount;
            }
        });
        return { transactions, totalIncome, totalExpense };
    }
};
exports.TransactionService = TransactionService;
exports.TransactionService = TransactionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(transaction_schema_1.Transaction.name)),
    __param(1, (0, mongoose_1.InjectModel)(shop_schema_1.Shop.name)),
    __param(2, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], TransactionService);
