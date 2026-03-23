import {
  Controller,
  Post,
  Body,
  UseGuards,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Put,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { EmployeeService } from './employee.service';
import { JwtAuthGuard } from 'src/authentication/guards/jwt.guard';
import { LoginDto } from './dto/login.dto';
import {
  RegisterDto,
  VerifyOtpDto,
  ToggleActivationDto,
} from './dto/employee.dto';

@Controller('employee')
export class EmployeeController {
  constructor(
    private employeeService: EmployeeService,
    private configService: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto, @Res() res: Response) {
    const result = await this.employeeService.login(loginDto);

    // Set cookies with security best practices
    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000, // 1 day
      path: '/',
    });

    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });

    return res.json({
      user: result.user,
      message: result.message,
    });
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto, @Req() req: Request) {
    const cookies = req.cookies;
    if (!cookies?.accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    return this.employeeService.register(registerDto, cookies.accessToken);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyEmployee(@Body() verifyOtpDto: VerifyOtpDto) {
    return this.employeeService.verifyEmployee(verifyOtpDto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res() res: Response) {
    const cookies = req.cookies;
    if (!cookies?.refreshToken) {
      throw new BadRequestException('Unauthorized');
    }

    const result = await this.employeeService.refreshAccessToken(
      cookies.refreshToken,
    );

    // Update access token cookie
    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000, // 1 day
      path: '/',
    });

    return res.json(result);
  }

  @Put('toggle-activation')
  @HttpCode(HttpStatus.OK)
  async toggleActivation(@Body() toggleDto: ToggleActivationDto) {
    return this.employeeService.toggleActivation(toggleDto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Res() res: Response) {
    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });
    return res.json({ message: 'User logged out successfully' });
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }
}
