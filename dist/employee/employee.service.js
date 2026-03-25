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
exports.EmployeeService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const uuid_1 = require("uuid");
const employee_schema_1 = require("./schemas/employee.schema");
const employer_schema_1 = require("./schemas/employer.schema");
const employee_otp_schema_1 = require("./schemas/employee-otp.schema");
const auth_service_1 = require("../authentication/auth/auth.service");
const util_1 = require("../lib/util");
let EmployeeService = class EmployeeService {
    employeeModel;
    employerModel;
    employeeOtpModel;
    authService;
    constructor(employeeModel, employerModel, employeeOtpModel, authService) {
        this.employeeModel = employeeModel;
        this.employerModel = employerModel;
        this.employeeOtpModel = employeeOtpModel;
        this.authService = authService;
    }
    async login(loginDto) {
        const { mobile } = loginDto;
        const employeeData = await this.employeeModel.findOne({ mobile });
        if (!employeeData) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (employeeData.isActive === false) {
            throw new common_1.UnauthorizedException('User deactivated');
        }
        const employerData = await this.employerModel.findOne({
            id: employeeData.employerId,
        });
        if (!employerData) {
            throw new common_1.UnauthorizedException('Unauthorized');
        }
        const user = employeeData.toObject();
        const { createdAt, updatedAt, __v, ...userInfo } = user;
        const accessToken = this.authService.signAccessToken(userInfo);
        const refreshToken = this.authService.signRefreshToken({
            mobile: employeeData.mobile,
        });
        const otpCode = (0, util_1.generateOtp)().toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        await this.employeeOtpModel.create({
            userId: employeeData._id,
            otpCode,
            expiresAt,
        });
        return {
            user: userInfo,
            accessToken,
            refreshToken,
            message: 'OTP sent successfully',
        };
    }
    async verifyOtp(userId, otpCode) {
        const otp = await this.employeeOtpModel.findOne({
            userId,
            otpCode,
            verified: false,
        });
        if (!otp) {
            throw new common_1.BadRequestException('Invalid or expired OTP');
        }
        if (new Date() > otp.expiresAt) {
            throw new common_1.BadRequestException('OTP has expired');
        }
        otp.verified = true;
        await otp.save();
        return { message: 'OTP verified successfully' };
    }
    async register(registerDto, accessToken) {
        const { mobile, username, shopId } = registerDto;
        const decoded = this.authService.verifyAccessToken(accessToken);
        if (!decoded) {
            throw new common_1.UnauthorizedException('Invalid or expired token');
        }
        const existingEmployee = await this.employeeModel.findOne({ mobile });
        if (existingEmployee) {
            throw new common_1.ConflictException('User already exists');
        }
        const newEmployee = new this.employeeModel({
            id: (0, uuid_1.v4)(),
            username,
            mobile,
            shopId,
            employerId: decoded.id || decoded.employerId,
        });
        await newEmployee.save();
        return { message: 'Employee created successfully' };
    }
    async verifyEmployee(verifyOtpDto) {
        const { mobile, otp } = verifyOtpDto;
        const user = await this.employeeModel.findOne({ mobile });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        let otpRecord;
        try {
            otpRecord = await this.employeeOtpModel.findOne({
                userId: user._id,
                otpCode: otp,
                verified: false,
            });
        }
        catch (error) {
            throw new common_1.BadRequestException('Cannot find any account associated with the OTP');
        }
        if (!otpRecord || otpRecord.expiresAt < new Date()) {
            throw new common_1.BadRequestException('Invalid or expired OTP');
        }
        otpRecord.verified = true;
        await otpRecord.save();
        return { message: 'Employee verified successfully' };
    }
    async refreshAccessToken(refreshToken) {
        const decodedToken = this.authService.verifyRefreshToken(refreshToken);
        if (!decodedToken) {
            throw new common_1.UnauthorizedException('Invalid or expired refresh token');
        }
        const foundUser = await this.employeeModel.findOne({
            mobile: decodedToken.mobile,
        });
        if (!foundUser) {
            throw new common_1.UnauthorizedException('User not found');
        }
        const userInfo = foundUser.toObject();
        const { createdAt, updatedAt, __v, ...cleanUserInfo } = userInfo;
        const newAccessToken = this.authService.signAccessToken(cleanUserInfo);
        return {
            accessToken: newAccessToken,
            message: 'Token refreshed successfully',
        };
    }
    async toggleActivation(toggleDto) {
        const { id, status } = toggleDto;
        const user = await this.employeeModel.findOne({ id });
        if (!user) {
            throw new common_1.NotFoundException('Employee not found');
        }
        user.isActive = !status;
        await user.save();
        return { message: 'Employee status updated successfully' };
    }
};
exports.EmployeeService = EmployeeService;
exports.EmployeeService = EmployeeService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __param(1, (0, mongoose_1.InjectModel)(employer_schema_1.Employer.name)),
    __param(2, (0, mongoose_1.InjectModel)(employee_otp_schema_1.EmployeeOtp.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        auth_service_1.AuthService])
], EmployeeService);
