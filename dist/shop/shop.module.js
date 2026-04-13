"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShopModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const shop_service_1 = require("./shop.service");
const shop_controller_1 = require("./shop.controller");
const shop_schema_1 = require("./schemas/shop.schema");
const employee_schema_1 = require("../employee/schemas/employee.schema");
const transaction_schema_1 = require("../transaction/schemas/transaction.schema");
const auth_module_1 = require("../authentication/auth/auth.module");
let ShopModule = class ShopModule {
};
exports.ShopModule = ShopModule;
exports.ShopModule = ShopModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: shop_schema_1.Shop.name, schema: shop_schema_1.ShopSchema },
                { name: employee_schema_1.Employee.name, schema: employee_schema_1.EmployeeSchema },
                { name: transaction_schema_1.Transaction.name, schema: transaction_schema_1.TransactionSchema },
            ]),
            auth_module_1.AuthModule,
        ],
        providers: [shop_service_1.ShopService],
        controllers: [shop_controller_1.ShopController],
        exports: [shop_service_1.ShopService],
    })
], ShopModule);
