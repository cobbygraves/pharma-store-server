import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { EmployerService } from './employer.service';
import { AuthService } from '../authentication/auth/auth.service';
import {
  LoginDto,
  RegisterDto,
  RequestPinResetDto,
  ResetPinDto,
  UpdateEmployeeDto,
} from './dto/employer.dto';
import { JwtAuthGuard } from '../authentication/guards/jwt.guard';
import { SubscriptionGuard } from '../authentication/guards/subscription.guard';

@Controller('employer')
export class EmployerController {
  constructor(
    private employerService: EmployerService,
    private configService: ConfigService,
    private authService: AuthService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto, @Res() res: Response) {
    const result = await this.employerService.login(loginDto);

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

    return res.json(result.user);
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto, @Res() res: Response) {
    const result = await this.employerService.register(registerDto);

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

    return res.status(201).json(result.user);
  }

  @Get('refresh-token')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Req() req: Request, @Res() res: Response) {
    const cookies = req.cookies;
    if (!cookies?.refreshToken) {
      throw new BadRequestException('Unauthorized');
    }

    const result = await this.employerService.refreshAccessToken(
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

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Res() res: Response) {
    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });
    return res.json({ message: 'User logged out successfully' });
  }

  @Post('request-reset')
  @HttpCode(HttpStatus.OK)
  async requestPinReset(@Body() requestDto: RequestPinResetDto) {
    return this.employerService.requestPinReset(requestDto);
  }

  @Post('verify-reset')
  @HttpCode(HttpStatus.OK)
  async verifyReset(@Body() resetPinDto: ResetPinDto) {
    return this.employerService.resetPin(resetPinDto);
  }

  @Get('employees')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async getEmployees(@Req() req: Request) {
    const cookies = req.cookies;
    if (!cookies?.accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    // Verify access token and get employer ID from decoded token
    // You may want to use a decorator here for cleaner code
    const decoded = this.extractAndVerifyToken(cookies.accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    return this.employerService.getEmployees(decoded.id);
  }

  @Get('employee/:id')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async getEmployee(@Param('id') employeeId: string, @Req() req: Request) {
    const cookies = req.cookies;
    if (!cookies?.accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    const decoded = this.extractAndVerifyToken(cookies.accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    return this.employerService.getEmployee(decoded.id, employeeId);
  }

  @Put('employee/:id')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async updateEmployee(
    @Param('id') employeeId: string,
    @Body() updateDto: UpdateEmployeeDto,
    @Req() req: Request,
  ) {
    const cookies = req.cookies;
    if (!cookies?.accessToken) {
      throw new BadRequestException('Unauthorized');
    }

    const decoded = this.extractAndVerifyToken(cookies.accessToken);
    if (!decoded) {
      throw new BadRequestException('Forbidden');
    }

    return this.employerService.updateEmployee(
      decoded.id,
      employeeId,
      updateDto,
    );
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }

  private extractAndVerifyToken(token: string): any {
    return this.authService.verifyAccessToken(token);
  }
}
