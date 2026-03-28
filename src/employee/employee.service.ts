import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Employee } from './schemas/employee.schema';
import { Employer } from 'src/employer/schemas/employer.schema';
import { EmployeeOtp } from './schemas/employee-otp.schema';
import { AuthService } from 'src/authentication/auth/auth.service';
import { generateOtp } from 'src/lib/util';
import { LoginDto } from './dto/login.dto';
import {
  RegisterDto,
  VerifyOtpDto,
  ToggleActivationDto,
} from './dto/employee.dto';

@Injectable()
export class EmployeeService {
  constructor(
    @InjectModel(Employee.name) private employeeModel: Model<Employee>,
    @InjectModel(Employer.name) private employerModel: Model<Employer>,
    @InjectModel(EmployeeOtp.name) private employeeOtpModel: Model<EmployeeOtp>,
    private authService: AuthService,
  ) {}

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

    // Generate and save OTP as string
    const otpCode = generateOtp().toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await this.employeeOtpModel.create({
      userId: employeeData._id,
      otpCode,
      expiresAt,
    });

    // TODO: Send OTP SMS (optional - commented out as per your code)
    // await sendOtpSms(this.configService, employeeData.mobile, otpCode);

    return {
      message: 'OTP sent successfully',
    };
  }

  async register(registerDto: RegisterDto, accessToken: string) {
    const { mobile, username, shopId } = registerDto;

    // Verify access token
    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Check if employee already exists
    const existingEmployee = await this.employeeModel.findOne({ mobile });
    if (existingEmployee) {
      throw new ConflictException('User already exists');
    }

    // Create new employee
    const newEmployee = new this.employeeModel({
      id: uuidv4(),
      username,
      mobile,
      shopId,
      employerId: decoded.id || decoded.employerId,
    });

    await newEmployee.save();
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
}
