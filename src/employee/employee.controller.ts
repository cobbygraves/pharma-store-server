import {
  Controller,
  Post,
  Body,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { EmployeeService } from './employee.service';
import { LoginDto } from './dto/login.dto';
import {
  RegisterDto,
  VerifyOtpDto,
  ToggleActivationDto,
} from './dto/employee.dto';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import { EmployerSubscriptionGuard } from '../authentication/guards/employer-subscription.guard';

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

    return res.json({
      message: result.message,
    });
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto, @Req() req: Request) {
    const user = req.user as any;
    return this.employeeService.register(registerDto, user.id);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyEmployee(
    @Body() verifyOtpDto: VerifyOtpDto,
    @Res() res: Response,
  ) {
    const result = await this.employeeService.verifyEmployee(verifyOtpDto);

    // Set cookies with security best practices
    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return res.json({
      data: { ...result.user, accessToken: result.accessToken },
    });
  }

  @Post('toggle-status')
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

  @Post('refresh')
  @UseGuards(JwtAuthGuard, EmployerSubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res() res: Response) {
    const refreshToken =
      req.cookies?.refreshToken ||
      req.headers?.authorization?.replace('Bearer ', '');

    if (!refreshToken) {
      throw new BadRequestException('Unauthorized');
    }

    const result = await this.employeeService.refreshAccessToken(refreshToken);

    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.json(result);
  }

  @Get('shop/:shopId')
  @UseGuards(JwtAuthGuard, EmployerSubscriptionGuard)
  async getEmployeesByShop(@Param('shopId') shopId: string) {
    return this.employeeService.getEmployeesByShop(shopId);
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }
}
