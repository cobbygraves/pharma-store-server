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
exports.ShopService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const uuid_1 = require("uuid");
const schedule_1 = require("@nestjs/schedule");
const shop_schema_1 = require("./schemas/shop.schema");
const transaction_schema_1 = require("../transaction/schemas/transaction.schema");
const employee_schema_1 = require("../employee/schemas/employee.schema");
let ShopService = class ShopService {
    shopModel;
    transactionModel;
    employeeModel;
    systemEmployeeId = null;
    constructor(shopModel, transactionModel, employeeModel) {
        this.shopModel = shopModel;
        this.transactionModel = transactionModel;
        this.employeeModel = employeeModel;
    }
    async getOrCreateSystemEmployee() {
        if (this.systemEmployeeId) {
            return this.systemEmployeeId;
        }
        let systemEmployee = await this.employeeModel.findOne({
            username: 'SYSTEM',
        });
        if (!systemEmployee) {
            systemEmployee = await this.employeeModel.create({
                id: (0, uuid_1.v4)(),
                username: 'SYSTEM',
                mobile: 'system@automated',
                role: 'EMPLOYEE',
                employerId: 'system',
                shopId: 'system',
                shop: {
                    name: 'SYSTEM',
                },
                isActive: true,
            });
            console.log('System employee created for automated transactions');
        }
        this.systemEmployeeId = systemEmployee.id;
        return systemEmployee.id;
    }
    async createShop(createShopDto, employerId) {
        const newShop = new this.shopModel({
            id: (0, uuid_1.v4)(),
            name: createShopDto.name,
            location: createShopDto.location,
            employerId,
        });
        const shop = await newShop.save();
        const { createdAt, ...shopInfo } = shop.toObject();
        return {
            message: 'Shop created successfully',
            data: shopInfo,
        };
    }
    async getShops(employerId) {
        const shops = await this.shopModel
            .find({ employerId })
            .select('-createdAt')
            .lean();
        return {
            message: 'Shops fetched successfully',
            data: shops,
        };
    }
    async getShop(id) {
        const shop = await this.shopModel.findOne({ id });
        if (!shop) {
            throw new common_1.NotFoundException('Shop not found');
        }
        return {
            message: 'Shop fetched successfully',
            data: shop,
        };
    }
    async updateShop(id, updateShopDto) {
        const shop = await this.shopModel.findOne({ id });
        let updatedSales = '';
        if (!shop) {
            throw new common_1.NotFoundException('Shop not found');
        }
        if (updateShopDto.paymentAmount) {
            updatedSales = (parseFloat(shop.currentSales) + parseFloat(updateShopDto.paymentAmount)).toString();
            updateShopDto.currentSales = updatedSales;
        }
        else {
            updateShopDto.currentSales = '0';
        }
        const updatedShop = await this.shopModel.findOneAndUpdate({ id }, updateShopDto, { new: true });
        return {
            message: 'Shop updated successfully',
            data: updatedShop,
        };
    }
    async resetDailySales() {
        console.log('Running daily sales reset at 11:30pm...');
        try {
            const systemEmployeeId = await this.getOrCreateSystemEmployee();
            const systemEmployee = await this.employeeModel.findOne({
                id: systemEmployeeId,
            });
            if (!systemEmployee || !systemEmployee.isActive) {
                throw new Error('System employee is not active');
            }
            const shopsWithSales = await this.shopModel.find({
                currentSales: { $gt: '0' },
            });
            for (const shop of shopsWithSales) {
                const currentSalesAmount = parseFloat(shop.currentSales);
                if (currentSalesAmount > 0) {
                    await this.transactionModel.create({
                        id: (0, uuid_1.v4)(),
                        type: transaction_schema_1.TransactionType.INCOME,
                        amount: currentSalesAmount,
                        shopId: shop.id,
                        employeeId: systemEmployeeId,
                        shop: { name: shop.name },
                        description: `Daily sales income for ${new Date().toLocaleDateString()}`,
                    });
                    console.log(`Created transaction for shop ${shop.name} with amount ${currentSalesAmount}`);
                }
            }
            await this.shopModel.updateMany({}, {
                currentSales: '0',
                isSalesOpen: false,
            });
            console.log('Daily sales reset completed successfully');
        }
        catch (error) {
            console.error('Error resetting daily sales:', error);
        }
    }
};
exports.ShopService = ShopService;
__decorate([
    (0, schedule_1.Cron)('0 45 23 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ShopService.prototype, "resetDailySales", null);
exports.ShopService = ShopService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(shop_schema_1.Shop.name)),
    __param(1, (0, mongoose_1.InjectModel)(transaction_schema_1.Transaction.name)),
    __param(2, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], ShopService);
