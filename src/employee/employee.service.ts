import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Employee } from './schemas/employee.schema';
import { Employer } from '../employer/schemas/employer.schema';
import { EmployeeOtp } from './schemas/employee-otp.schema';
import { AuthService } from '../authentication/auth/auth.service';
import { generateOtp } from '../lib/util';
import { LoginDto } from './dto/login.dto';
import {
  RegisterDto,
  VerifyOtpDto,
  ToggleActivationDto,
} from './dto/employee.dto';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { SubscriptionService } from '../subscription/subscription.service';
import { SubscriptionExpiredException } from '../authentication/exceptions/subscription-expired.exception';

const VALID_TEST_OTP = /^\d{6}$/;

@Injectable()
export class EmployeeService {
  private readonly logger = new Logger(EmployeeService.name);

  /**
   * Demo login for showing someone the employee side: this one mobile gets a
   * fixed code instead of an SMS. Both env vars must be set, or neither applies.
   */
  private readonly testEmployee?: { mobile: string; otp: string };

  constructor(
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
    @InjectModel(EmployeeOtp.name) private employeeOtpModel: Model<EmployeeOtp>,
    private authService: AuthService,
    private configService: ConfigService,
    private subscriptionService: SubscriptionService,
  ) {
    const mobile = this.configService
      .get<string>('TEST_EMPLOYEE_MOBILE')
      ?.trim();
    const otp = this.configService.get<string>('TEST_EMPLOYEE_OTP')?.trim();

    if (mobile && otp) {
      if (VALID_TEST_OTP.test(otp)) {
        this.testEmployee = { mobile, otp };
      } else {
        // The verify screens only accept six digits, so any other code could
        // never be typed in. Say so at boot rather than at the demo.
        this.logger.error(
          'Ignoring TEST_EMPLOYEE_OTP: it must be exactly six digits',
        );
      }
    }
  }

  async login(loginDto: LoginDto) {
    const { mobile } = loginDto;

    // Find employee by mobile
    const employeeData = await this.employeeModel.findOne({ mobile });

    if (!employeeData) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (employeeData.isActive === false) {
      throw new UnauthorizedException('User deactivated');
    }

    // Find employer
    const employerData = await this.employerModel.findOne({
      id: employeeData.employerId,
    });

    if (!employerData) {
      throw new UnauthorizedException('Unauthorized');
    }

    // Check employer subscription
    const hasAccess = await this.subscriptionService.checkAccess(
      employerData.id as string,
    );

    if (!hasAccess) {
      throw new SubscriptionExpiredException(
        'Service unavailable. Employer subscription has expired.',
      );
    }

    const isTestEmployee = this.testEmployee?.mobile === mobile;

    // Generate and save OTP as string
    const otpCode = isTestEmployee
      ? this.testEmployee!.otp
      : generateOtp().toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await this.employeeOtpModel.create({
      userId: employeeData._id,
      otpCode,
      expiresAt,
    });

    // The tester already knows the code, and the number may not be a real phone
    if (isTestEmployee) {
      return { message: 'OTP sent successfully' };
    }

    try {
      const data = {
        sender: 'PharmaStore',
        message: `Your login verification code is: ${otpCode}. Valid for 5 minutes. Do not share this code with anyone.
    `,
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

  async register(registerDto: RegisterDto, employerId: string) {
    const { mobile, username, shopId, viewStock, viewSales, authorizePayment } =
      registerDto;

    // Check if employee already exists
    const existingEmployee = await this.employeeModel.findOne({ mobile });
    if (existingEmployee && existingEmployee.isActive) {
      throw new ConflictException(
        'User already exists with an active employer',
      );
    }

    if (existingEmployee) {
      existingEmployee.username = username;
      existingEmployee.shopId = shopId;
      existingEmployee.viewStock = viewStock;
      existingEmployee.viewSales = viewSales;
      existingEmployee.authorizePayment = authorizePayment ?? false;
      existingEmployee.employerId = employerId;
      existingEmployee.isActive = true;
      await existingEmployee.save();
    } else {
      // Create new employee
      const newEmployee = new this.employeeModel({
        id: randomUUID(),
        username,
        mobile,
        shopId,
        viewStock,
        viewSales,
        authorizePayment: authorizePayment ?? false,
        employerId: employerId,
      });

      await newEmployee.save();
    }

    return { message: 'Employee created successfully' };
  }

  async verifyEmployee(verifyOtpDto: VerifyOtpDto) {
    const { mobile, otp } = verifyOtpDto;

    // Find employee by mobile
    const user = await this.employeeModel.findOne({ mobile });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Find OTP record
    let otpRecord = await this.employeeOtpModel.findOne({
      userId: user._id,
      otpCode: otp,
      verified: false,
    });

    if (!otpRecord) {
      throw new BadRequestException('Invalid OTP');
    }

    if (otpRecord.expiresAt < new Date()) {
      throw new BadRequestException('expired OTP');
    }

    otpRecord.verified = true;
    await otpRecord.save();

    // Return user info without sensitive fields and tokens
    const userData = user.toObject();
    const { createdAt, updatedAt, __v, ...userInfo } = userData;

    // Generate tokens
    const accessToken = this.authService.signAccessToken(userInfo);

    const refreshToken = this.authService.signRefreshToken({
      mobile: userData.mobile,
    });

    return {
      user: userInfo,
      accessToken,
      refreshToken,
      message: 'Employee verified successfully',
    };
  }

  async refreshAccessToken(refreshToken: string) {
    // Verify refresh token
    const decodedToken = this.authService.verifyRefreshToken(refreshToken);
    if (!decodedToken) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Find user by mobile from decoded token
    const foundUser = await this.employeeModel.findOne({
      mobile: decodedToken.mobile,
    });
    if (!foundUser) {
      throw new UnauthorizedException('User not found');
    }

    // Generate new access token
    const userInfo = foundUser.toObject();
    const { createdAt, updatedAt, __v, ...cleanUserInfo } = userInfo;
    const newAccessToken = this.authService.signAccessToken(cleanUserInfo);

    return {
      accessToken: newAccessToken,
      message: 'Token refreshed successfully',
    };
  }

  async toggleActivation(toggleDto: ToggleActivationDto) {
    const { id, status } = toggleDto;

    const user = await this.employeeModel.findOne({ id });
    if (!user) {
      throw new NotFoundException('Employee not found');
    }

    user.isActive = !status;
    await user.save();

    return { message: 'Employee status updated successfully' };
  }

  async getEmployeesByShop(shopId: string) {
    const employees = await this.employeeModel.find({ shopId });
    return { data: employees };
  }
}
