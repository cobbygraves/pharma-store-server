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
exports.TransactionController = void 0;
const common_1 = require("@nestjs/common");
const transaction_service_1 = require("./transaction.service");
const jwt_guard_1 = require("../authentication/guards/jwt.guard");
const transaction_dto_1 = require("./dto/transaction.dto");
const employee_status_guard_1 = require("../authentication/guards/employee-status.guard");
let TransactionController = class TransactionController {
    transactionService;
    constructor(transactionService) {
        this.transactionService = transactionService;
    }
    async getDashboardTransactions(dashboardDto) {
        const result = await this.transactionService.getDashboardTransactions(dashboardDto);
        return {
            message: 'Dashboard transactions fetched successfully',
            data: result,
        };
    }
    async createTransaction(createTransactionDto, req) {
        const user = req.user;
        const transaction = await this.transactionService.createTransaction(createTransactionDto, user.id, user.shopId);
        return {
            message: 'Transaction created successfully',
            data: transaction,
        };
    }
    async getTransactionsByShop(shopId) {
        const transactions = await this.transactionService.getTransactionsByShop(shopId);
        return {
            message: 'Transaction fetched successfully',
            data: transactions,
        };
    }
    async getTransactionsByEmployee(employeeId) {
        const transactions = await this.transactionService.getTransactionsByEmployee(employeeId);
        return {
            message: 'Transaction fetched successfully',
            data: transactions,
        };
    }
    async getTransactionsByEmployer(employerId) {
        const transactions = await this.transactionService.getTransactionsByEmployer(employerId);
        return {
            message: 'Transaction fetched successfully',
            data: transactions,
        };
    }
};
exports.TransactionController = TransactionController;
__decorate([
    (0, common_1.Post)('overview'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [transaction_dto_1.DashboardTransactionDto]),
    __metadata("design:returntype", Promise)
], TransactionController.prototype, "getDashboardTransactions", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseGuards)(jwt_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(employee_status_guard_1.EmployeeStatusGuard),
    (0, common_1.HttpCode)(201),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [transaction_dto_1.CreateTransactionDto, Object]),
    __metadata("design:returntype", Promise)
], TransactionController.prototype, "createTransaction", null);
__decorate([
    (0, common_1.Get)('shop/:shopId'),
    __param(0, (0, common_1.Param)('shopId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], TransactionController.prototype, "getTransactionsByShop", null);
__decorate([
    (0, common_1.Get)('employee/:employeeId'),
    __param(0, (0, common_1.Param)('employeeId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], TransactionController.prototype, "getTransactionsByEmployee", null);
__decorate([
    (0, common_1.Get)('employer/:employerId'),
    __param(0, (0, common_1.Param)('employerId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], TransactionController.prototype, "getTransactionsByEmployer", null);
exports.TransactionController = TransactionController = __decorate([
    (0, common_1.Controller)('transaction'),
    __metadata("design:paramtypes", [transaction_service_1.TransactionService])
], TransactionController);
