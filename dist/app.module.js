"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const schedule_1 = require("@nestjs/schedule");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const mongoose_1 = require("@nestjs/mongoose");
const config_1 = require("@nestjs/config");
const http_exception_filter_1 = require("./filters/http-exception.filter");
const auth_context_interceptor_1 = require("./authentication/interceptors/auth-context.interceptor");
const auth_module_1 = require("./authentication/auth/auth.module");
const employee_module_1 = require("./employee/employee.module");
const employer_module_1 = require("./employer/employer.module");
const log_module_1 = require("./log/log.module");
const product_module_1 = require("./product/product.module");
const shop_module_1 = require("./shop/shop.module");
const transaction_module_1 = require("./transaction/transaction.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            schedule_1.ScheduleModule.forRoot(),
            config_1.ConfigModule.forRoot({
                isGlobal: true,
            }),
            mongoose_1.MongooseModule.forRootAsync({
                useFactory: async (configService) => ({
                    uri: configService.get('MONGO_URL'),
                    retryAttempts: 5,
                    retryDelay: 3000,
                }),
                inject: [config_1.ConfigService],
            }),
            auth_module_1.AuthModule,
            employee_module_1.EmployeeModule,
            employer_module_1.EmployerModule,
            log_module_1.LogModule,
            product_module_1.ProductModule,
            shop_module_1.ShopModule,
            transaction_module_1.TransactionModule,
        ],
        controllers: [app_controller_1.AppController],
        providers: [
            app_service_1.AppService,
            http_exception_filter_1.AllExceptionsFilter,
            {
                provide: core_1.APP_INTERCEPTOR,
                useClass: auth_context_interceptor_1.AuthContextInterceptor,
            },
        ],
    })
], AppModule);
