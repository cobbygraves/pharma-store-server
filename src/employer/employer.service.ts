import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { Employer } from './schemas/employer.schema';
import { EmployerOtp } from './schemas/employer-otp.schema';
import { Employee } from '../employee/schemas/employee.schema';
import { AuthService } from '../authentication/auth/auth.service';
import { generateOtp } from '../lib/util';
import {
  LoginDto,
  RegisterDto,
  RequestPinResetDto,
  ResetPinDto,
  UpdateEmployeeDto,
} from './dto/employer.dto';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { SubscriptionService } from '../subscription/subscription.service';

@Injectable()
export class EmployerService {
  constructor(
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
    @InjectModel(EmployerOtp.name) private employerOtpModel: Model<EmployerOtp>,
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
    private authService: AuthService,
    private configService: ConfigService,
    private subscriptionService: SubscriptionService,
  ) {}

  async login(loginDto: LoginDto) {
    const { mobile, pin } = loginDto;

    // Find employer with pin (pin is select: false by default)
    const userData = await this.employerModel
      .findOne({ mobile })
      .select('+pin')
      .lean();

    if (!userData) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Ensure pin exists before comparing
    if (!userData.pin) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify pin using bcryptjs
    const isPinValid = await bcrypt.compare(pin, userData.pin);
    if (!isPinValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Prepare user info without pin
    const { pin: _, ...userInfo } = userData;

    // Generate tokens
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

  /** Sets the billing email used for Paystack checkout. */
  async updateEmail(employerId: string, email: string) {
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new BadRequestException('Enter a valid email address');
    }

    const employer = await this.employerModel.findOneAndUpdate(
      { id: employerId },
      { email: normalized },
      { new: true },
    );
    if (!employer) throw new NotFoundException('Employer not found');

    const { pin: _, ...userInfo } = employer.toObject();
    return { message: 'Email updated', data: userInfo };
  }

  async register(registerDto: RegisterDto) {
    const { mobile, username, pin, email } = registerDto;

    // Check if employer already exists
    const existingUser = await this.employerModel.findOne({ mobile });
    if (existingUser) {
      throw new ConflictException('User already exists, please login');
    }

    // Hash pin
    const hashedPin = await this.authService.hashBcrypt(pin);

    // Create new employer
    const newEmployer = new this.employerModel({
      id: randomUUID(),
      username,
      email: email?.trim().toLowerCase() || null,
      mobile,
      pin: hashedPin,
    });

    const employer = await newEmployer.save();

    // Start free trial
    await this.subscriptionService.startTrial(employer.id as string);

    // Prepare user info without pin
    const { pin: _, ...userInfo } = employer.toObject();

    // Generate tokens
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

  async refreshAccessToken(refreshToken: string) {
    // Verify refresh token
    const decodedToken = this.authService.verifyRefreshToken(refreshToken);
    if (!decodedToken) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Find employer by mobile from decoded token
    const foundUser = await this.employerModel.findOne({
      mobile: decodedToken.mobile,
    });

    if (!foundUser) {
      throw new UnauthorizedException('User not found');
    }

    // Prepare user info
    const userInfo = foundUser.toObject();

    // Generate new access token
    const newAccessToken = this.authService.signAccessToken(userInfo);

    return {
      accessToken: newAccessToken,
      message: 'Token refreshed successfully',
    };
  }

  async requestPinReset(requestDto: RequestPinResetDto) {
    const { mobile } = requestDto;

    const user = await this.employerModel.findOne({ mobile });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Generate OTP
    const otpCode = generateOtp().toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await this.employerOtpModel.create({
      userId: user._id,
      otpCode,
      expiresAt,
    });

    try {
      const data = {
        sender: 'PharmaStore',
        message: `Your pin reset code is: ${otpCode}. Valid for 5 minutes. If you did not request this, please ignore.`,
        recipient: [mobile],
        is_schedule: false,
        schedule_date: '',
      };

      await axios.post(
        `https://api.mnotify.com/api/sms/quick?key=${this.configService.get<string>('MNOTIFY_API_KEY')}`,
        data,
        {
          headers: { 'Content-Type': 'application/json' },
        },
      );

      return { message: 'OTP sent successfully' };
    } catch (error) {
      throw new InternalServerErrorException('Failed to send OTP');
    }
  }

  async resetPin(resetPinDto: ResetPinDto) {
    const { mobile, otp, newPin, confirmPin } = resetPinDto;

    if (newPin !== confirmPin) {
      throw new BadRequestException('Pins do not match');
    }

    // Find user
    const user = await this.employerModel.findOne({ mobile });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Find OTP record
    let otpRecord: EmployerOtp | null;
    try {
      otpRecord = await this.employerOtpModel.findOne({
        userId: user._id,
        otpCode: otp,
        verified: false,
      });
    } catch (error) {
      throw new BadRequestException(
        'Cannot find any account associated with the OTP',
      );
    }

    if (
      !otpRecord ||
      !otpRecord.expiresAt ||
      otpRecord.expiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    // Hash new pin
    const hashedPin = await this.authService.hashBcrypt(newPin);

    // Update employer pin
    await this.employerModel.updateOne({ mobile }, { pin: hashedPin });

    // Mark OTP as verified
    otpRecord.verified = true;
    await otpRecord.save();

    return { message: 'PIN reset successful' };
  }

  async getEmployees(employerId: string) {
    const employees = await this.employeeModel.find({
      employerId,
    });

    return {
      message: 'Employees fetched successfully',
      data: employees,
    };
  }

  async getEmployee(employerId: string, employeeId: string) {
    const employee = await this.employeeModel.findOne({
      id: employeeId,
      employerId,
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return {
      message: 'Employee fetched successfully',
      data: employee,
    };
  }

  async updateEmployee(
    employerId: string,
    employeeId: string,
    updateDto: UpdateEmployeeDto,
  ) {
    const employee = await this.employeeModel.findOneAndUpdate(
      {
        id: employeeId,
        employerId,
      },
      updateDto,
      { new: true },
    );

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return {
      message: 'Employee updated successfully',
      data: employee,
    };
  }
}
