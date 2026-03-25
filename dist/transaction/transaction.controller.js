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
const auth_service_1 = require("../authentication/auth/auth.service");
const transaction_dto_1 = require("./dto/transaction.dto");
let TransactionController = class TransactionController {
    transactionService;
    authService;
    constructor(transactionService, authService) {
        this.transactionService = transactionService;
        this.authService = authService;
    }
    async getDashboardTransactions(dashboardDto) {
        const result = await this.transactionService.getDashboardTransactions(dashboardDto);
        return {
            message: 'Dashboard transactions fetched successfully',
            data: result,
        };
    }
    async createTransaction(createTransactionDto, req) {
        const { accessToken } = req.cookies;
        if (!accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.authService.verifyAccessToken(accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        const transaction = await this.transactionService.createTransaction(createTransactionDto, decoded.id, decoded.shopId);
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
    async getTransactions() {
        const transactions = await this.transactionService.getTransactions();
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
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TransactionController.prototype, "getTransactions", null);
exports.TransactionController = TransactionController = __decorate([
    (0, common_1.Controller)('transaction'),
    __metadata("design:paramtypes", [transaction_service_1.TransactionService,
        auth_service_1.AuthService])
], TransactionController);
