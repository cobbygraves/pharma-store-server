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
  UpdateEmployerEmailDto,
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

    return res.json({ ...result.user, accessToken: result.accessToken });
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto, @Res() res: Response) {
    const result = await this.employerService.register(registerDto);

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

    return res.status(201).json({ ...result.user, accessToken: result.accessToken });
  }

  @Get('refresh-token')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Req() req: Request, @Res() res: Response) {
    const refreshToken =
      req.cookies?.refreshToken ||
      req.headers?.authorization?.replace('Bearer ', '');

    if (!refreshToken) {
      throw new BadRequestException('Unauthorized');
    }

    const result = await this.employerService.refreshAccessToken(refreshToken);

    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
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
    const token = this.extractTokenFromRequest(req);
    if (!token) throw new BadRequestException('Unauthorized');
    const decoded = this.extractAndVerifyToken(token);
    if (!decoded) throw new BadRequestException('Forbidden');
    return this.employerService.getEmployees(decoded.id);
  }

  @Get('employee/:id')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async getEmployee(@Param('id') employeeId: string, @Req() req: Request) {
    const token = this.extractTokenFromRequest(req);
    if (!token) throw new BadRequestException('Unauthorized');
    const decoded = this.extractAndVerifyToken(token);
    if (!decoded) throw new BadRequestException('Forbidden');
    return this.employerService.getEmployee(decoded.id, employeeId);
  }

  @Put('email')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateEmail(
    @Body() dto: UpdateEmployerEmailDto,
    @Req() req: Request,
  ) {
    const user = req.user as { id: string };
    return this.employerService.updateEmail(user.id, dto?.email ?? '');
  }

  @Put('employee/:id')
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @HttpCode(HttpStatus.OK)
  async updateEmployee(
    @Param('id') employeeId: string,
    @Body() updateDto: UpdateEmployeeDto,
    @Req() req: Request,
  ) {
    const token = this.extractTokenFromRequest(req);
    if (!token) throw new BadRequestException('Unauthorized');
    const decoded = this.extractAndVerifyToken(token);
    if (!decoded) throw new BadRequestException('Forbidden');
    return this.employerService.updateEmployee(decoded.id, employeeId, updateDto);
  }

  private extractTokenFromRequest(req: Request): string | null {
    return (
      req.cookies?.accessToken ||
      req.headers?.authorization?.replace('Bearer ', '') ||
      null
    );
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }

  private extractAndVerifyToken(token: string): any {
    return this.authService.verifyAccessToken(token);
  }
}
