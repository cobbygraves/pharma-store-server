"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployeeModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const employee_service_1 = require("./employee.service");
const employee_controller_1 = require("./employee.controller");
const employee_schema_1 = require("./schemas/employee.schema");
const employer_schema_1 = require("../employer/schemas/employer.schema");
const employee_otp_schema_1 = require("./schemas/employee-otp.schema");
const shop_schema_1 = require("../shop/schemas/shop.schema");
const auth_module_1 = require("../authentication/auth/auth.module");
const employee_status_guard_1 = require("../authentication/guards/employee-status.guard");
let EmployeeModule = class EmployeeModule {
};
exports.EmployeeModule = EmployeeModule;
exports.EmployeeModule = EmployeeModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: employee_schema_1.Employee.name, schema: employee_schema_1.EmployeeSchema },
                { name: employer_schema_1.Employer.name, schema: employer_schema_1.EmployerSchema },
                { name: employee_otp_schema_1.EmployeeOtp.name, schema: employee_otp_schema_1.EmployeeOtpSchema },
                { name: shop_schema_1.Shop.name, schema: shop_schema_1.ShopSchema },
            ]),
            auth_module_1.AuthModule,
        ],
        providers: [employee_service_1.EmployeeService, employee_status_guard_1.EmployeeStatusGuard],
        controllers: [employee_controller_1.EmployeeController],
        exports: [employee_service_1.EmployeeService, employee_status_guard_1.EmployeeStatusGuard, mongoose_1.MongooseModule],
    })
], EmployeeModule);
