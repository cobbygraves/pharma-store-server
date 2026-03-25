"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployerModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const employer_service_1 = require("./employer.service");
const employer_controller_1 = require("./employer.controller");
const employer_schema_1 = require("./schemas/employer.schema");
const employer_otp_schema_1 = require("./schemas/employer-otp.schema");
const employee_schema_1 = require("../employee/schemas/employee.schema");
const auth_module_1 = require("../authentication/auth/auth.module");
let EmployerModule = class EmployerModule {
};
exports.EmployerModule = EmployerModule;
exports.EmployerModule = EmployerModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: employer_schema_1.Employer.name, schema: employer_schema_1.EmployerSchema },
                { name: employer_otp_schema_1.EmployerOtp.name, schema: employer_otp_schema_1.EmployerOtpSchema },
                { name: employee_schema_1.Employee.name, schema: employee_schema_1.EmployeeSchema },
            ]),
            auth_module_1.AuthModule,
        ],
        providers: [employer_service_1.EmployerService],
        controllers: [employer_controller_1.EmployerController],
        exports: [employer_service_1.EmployerService],
    })
], EmployerModule);
