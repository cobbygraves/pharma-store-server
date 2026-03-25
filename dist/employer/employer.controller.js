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
exports.EmployerController = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const employer_service_1 = require("./employer.service");
const auth_service_1 = require("../authentication/auth/auth.service");
const employer_dto_1 = require("./dto/employer.dto");
let EmployerController = class EmployerController {
    employerService;
    configService;
    authService;
    constructor(employerService, configService, authService) {
        this.employerService = employerService;
        this.configService = configService;
        this.authService = authService;
    }
    async login(loginDto, res) {
        const result = await this.employerService.login(loginDto);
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
        return res.json(result.user);
    }
    async register(registerDto, res) {
        const result = await this.employerService.register(registerDto);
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
        return res.status(201).json(result.user);
    }
    async refreshToken(req, res) {
        const cookies = req.cookies;
        if (!cookies?.refreshToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const result = await this.employerService.refreshAccessToken(cookies.refreshToken);
        res.cookie('accessToken', result.accessToken, {
            httpOnly: true,
            secure: this.isProduction(),
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/',
        });
        return res.json(result);
    }
    async logout(res) {
        res.clearCookie('accessToken', { path: '/' });
        res.clearCookie('refreshToken', { path: '/' });
        return res.json({ message: 'User logged out successfully' });
    }
    async requestPinReset(requestDto) {
        return this.employerService.requestPinReset(requestDto);
    }
    async verifyReset(resetPinDto) {
        return this.employerService.resetPin(resetPinDto);
    }
    async getEmployees(req) {
        const cookies = req.cookies;
        if (!cookies?.accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.extractAndVerifyToken(cookies.accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        return this.employerService.getEmployees(decoded.id);
    }
    async getEmployee(employeeId, req) {
        const cookies = req.cookies;
        if (!cookies?.accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.extractAndVerifyToken(cookies.accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        return this.employerService.getEmployee(decoded.id, employeeId);
    }
    async updateEmployee(employeeId, updateDto, req) {
        const cookies = req.cookies;
        if (!cookies?.accessToken) {
            throw new common_1.BadRequestException('Unauthorized');
        }
        const decoded = this.extractAndVerifyToken(cookies.accessToken);
        if (!decoded) {
            throw new common_1.BadRequestException('Forbidden');
        }
        return this.employerService.updateEmployee(decoded.id, employeeId, updateDto);
    }
    isProduction() {
        return this.configService.get('NODE_ENV') === 'production';
    }
    extractAndVerifyToken(token) {
        return this.authService.verifyAccessToken(token);
    }
};
exports.EmployerController = EmployerController;
__decorate([
    (0, common_1.Post)('login'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [employer_dto_1.LoginDto, Object]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "login", null);
__decorate([
    (0, common_1.Post)('register'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [employer_dto_1.RegisterDto, Object]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "register", null);
__decorate([
    (0, common_1.Get)('refresh-token'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "refreshToken", null);
__decorate([
    (0, common_1.Post)('logout'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "logout", null);
__decorate([
    (0, common_1.Post)('request-reset'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [employer_dto_1.RequestPinResetDto]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "requestPinReset", null);
__decorate([
    (0, common_1.Post)('verify-reset'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [employer_dto_1.ResetPinDto]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "verifyReset", null);
__decorate([
    (0, common_1.Get)('employees'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "getEmployees", null);
__decorate([
    (0, common_1.Get)('employee/:id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "getEmployee", null);
__decorate([
    (0, common_1.Put)('employee/:id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, employer_dto_1.UpdateEmployeeDto, Object]),
    __metadata("design:returntype", Promise)
], EmployerController.prototype, "updateEmployee", null);
exports.EmployerController = EmployerController = __decorate([
    (0, common_1.Controller)('employer'),
    __metadata("design:paramtypes", [employer_service_1.EmployerService,
        config_1.ConfigService,
        auth_service_1.AuthService])
], EmployerController);
