"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployerService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const uuid_1 = require("uuid");
const bcrypt = __importStar(require("bcryptjs"));
const employer_schema_1 = require("./schemas/employer.schema");
const employer_otp_schema_1 = require("./schemas/employer-otp.schema");
const employee_schema_1 = require("../employee/schemas/employee.schema");
const auth_service_1 = require("../authentication/auth/auth.service");
const util_1 = require("../lib/util");
let EmployerService = class EmployerService {
    employerModel;
    employerOtpModel;
    employeeModel;
    authService;
    constructor(employerModel, employerOtpModel, employeeModel, authService) {
        this.employerModel = employerModel;
        this.employerOtpModel = employerOtpModel;
        this.employeeModel = employeeModel;
        this.authService = authService;
    }
    async login(loginDto) {
        const { mobile, pin } = loginDto;
        const userData = await this.employerModel
            .findOne({ mobile })
            .select('+pin')
            .lean();
        if (!userData) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!userData.pin) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const isPinValid = await bcrypt.compare(pin, userData.pin);
        if (!isPinValid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const { pin: _, ...userInfo } = userData;
        const accessToken = this.authService.signAccessToken(userInfo);
        const refreshToken = this.authService.signRefreshToken({
            mobile: userData.mobile,
        });
        return {
            user: userInfo,
            accessToken,
            refreshToken,
            message: 'Login successful',
        };
    }
    async register(registerDto) {
        const { mobile, username, pin, confirmPin } = registerDto;
        if (pin !== confirmPin) {
            throw new common_1.BadRequestException('Pins do not match');
        }
        const existingUser = await this.employerModel.findOne({ mobile });
        if (existingUser) {
            throw new common_1.ConflictException('User already exists, please login');
        }
        const hashedPin = await bcrypt.hash(pin, 10);
        const newEmployer = new this.employerModel({
            id: (0, uuid_1.v4)(),
            username,
            mobile,
            pin: hashedPin,
        });
        const employer = await newEmployer.save();
        const { pin: _, ...userInfo } = employer.toObject();
        const accessToken = this.authService.signAccessToken(userInfo);
        const refreshToken = this.authService.signRefreshToken({
            mobile: employer.mobile,
        });
        return {
            user: userInfo,
            accessToken,
            refreshToken,
            message: 'Employer registered successfully',
        };
    }
    async refreshAccessToken(refreshToken) {
        const decodedToken = this.authService.verifyRefreshToken(refreshToken);
        if (!decodedToken) {
            throw new common_1.UnauthorizedException('Invalid or expired refresh token');
        }
        const foundUser = await this.employerModel.findOne({
            mobile: decodedToken.mobile,
        });
        if (!foundUser) {
            throw new common_1.UnauthorizedException('User not found');
        }
        const userInfo = foundUser.toObject();
        const newAccessToken = this.authService.signAccessToken(userInfo);
        return {
            accessToken: newAccessToken,
            message: 'Token refreshed successfully',
        };
    }
    async requestPinReset(requestDto) {
        const { mobile } = requestDto;
        const user = await this.employerModel.findOne({ mobile });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const otpCode = (0, util_1.generateOtp)().toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        await this.employerOtpModel.create({
            userId: user._id,
            otpCode,
            expiresAt,
        });
        return { message: 'OTP sent successfully' };
    }
    async resetPin(resetPinDto) {
        const { mobile, otp, newPin, confirmPin } = resetPinDto;
        if (newPin !== confirmPin) {
            throw new common_1.BadRequestException('Pins do not match');
        }
        const user = await this.employerModel.findOne({ mobile });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        let otpRecord;
        try {
            otpRecord = await this.employerOtpModel.findOne({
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
        const hashedPin = await bcrypt.hash(newPin, 10);
        await this.employerModel.updateOne({ mobile }, { pin: hashedPin });
        otpRecord.verified = true;
        await otpRecord.save();
        return { message: 'PIN reset successful' };
    }
    async getEmployees(employerId) {
        const employees = await this.employeeModel.find({
            employerId,
        });
        return {
            message: 'Employees fetched successfully',
            data: employees,
        };
    }
    async getEmployee(employerId, employeeId) {
        const employee = await this.employeeModel.findOne({
            id: employeeId,
            employerId,
        });
        if (!employee) {
            throw new common_1.NotFoundException('Employee not found');
        }
        return {
            message: 'Employee fetched successfully',
            data: employee,
        };
    }
    async updateEmployee(employerId, employeeId, updateDto) {
        const employee = await this.employeeModel.findOneAndUpdate({
            id: employeeId,
            employerId,
        }, updateDto, { new: true });
        if (!employee) {
            throw new common_1.NotFoundException('Employee not found');
        }
        return {
            message: 'Employee updated successfully',
            data: employee,
        };
    }
};
exports.EmployerService = EmployerService;
exports.EmployerService = EmployerService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(employer_schema_1.Employer.name)),
    __param(1, (0, mongoose_1.InjectModel)(employer_otp_schema_1.EmployerOtp.name)),
    __param(2, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        auth_service_1.AuthService])
], EmployerService);
