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
exports.EmployeeController = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const employee_service_1 = require("./employee.service");
const employee_status_guard_1 = require("../authentication/guards/employee-status.guard");
const login_dto_1 = require("./dto/login.dto");
const employee_dto_1 = require("./dto/employee.dto");
let EmployeeController = class EmployeeController {
    employeeService;
    configService;
    constructor(employeeService, configService) {
        this.employeeService = employeeService;
        this.configService = configService;
    }
    async login(loginDto, res) {
        const result = await this.employeeService.login(loginDto);
        return res.json({
            message: result.message,
        });
    }
    async register(registerDto, req) {
        const user = req.user;
        return this.employeeService.register(registerDto, user.id);
    }
    async verifyEmployee(verifyOtpDto, res) {
        const result = await this.employeeService.verifyEmployee(verifyOtpDto);
        res.cookie('accessToken', result.accessToken, {
            httpOnly: true,
            secure: this.isProduction(),
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/',
        });
        res.cookie('refreshToken', result.refreshToken, {
            httpOnly: true,
            secure: this.isProduction(),
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: '/',
        });
        return res.json({
            data: result.user,
        });
    }
    async toggleActivation(toggleDto) {
        return this.employeeService.toggleActivation(toggleDto);
    }
    async logout(res) {
        res.clearCookie('accessToken', { path: '/' });
        res.clearCookie('refreshToken', { path: '/' });
        return res.json({ message: 'User logged out successfully' });
    }
    async refresh(req, res) {
        const cookies = req.cookies;
        if (!cookies?.refreshToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const result = await this.employeeService.refreshAccessToken(cookies.refreshToken);
        res.cookie('accessToken', result.accessToken, {
            httpOnly: true,
            secure: this.isProduction(),
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/',
        });
        return res.json(result);
    }
    isProduction() {
        return this.configService.get('NODE_ENV') === 'production';
    }
};
exports.EmployeeController = EmployeeController;
__decorate([
    (0, common_1.Post)('login'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_dto_1.LoginDto, Object]),
    __metadata("design:returntype", Promise)
], EmployeeController.prototype, "login", null);
__decorate([
    (0, common_1.Post)('register'),
    (0, common_1.UseGuards)(employee_status_guard_1.EmployeeStatusGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [employee_dto_1.RegisterDto, Object]),
    __metadata("design:returntype", Promise)
], EmployeeController.prototype, "register", null);
__decorate([
    (0, common_1.Post)('verify'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [employee_dto_1.VerifyOtpDto, Object]),
    __metadata("design:returntype", Promise)
], EmployeeController.prototype, "verifyEmployee", null);
__decorate([
    (0, common_1.Post)('toggle-status'),
    (0, common_1.UseGuards)(employee_status_guard_1.EmployeeStatusGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [employee_dto_1.ToggleActivationDto]),
    __metadata("design:returntype", Promise)
], EmployeeController.prototype, "toggleActivation", null);
__decorate([
    (0, common_1.Post)('logout'),
    (0, common_1.UseGuards)(employee_status_guard_1.EmployeeStatusGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EmployeeController.prototype, "logout", null);
__decorate([
    (0, common_1.Post)('refresh'),
    (0, common_1.UseGuards)(employee_status_guard_1.EmployeeStatusGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], EmployeeController.prototype, "refresh", null);
exports.EmployeeController = EmployeeController = __decorate([
    (0, common_1.Controller)('employee'),
    __metadata("design:paramtypes", [employee_service_1.EmployeeService,
        config_1.ConfigService])
], EmployeeController);
