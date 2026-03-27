import {
  Controller,
  Get,
  UseGuards,
  Req,
  Post,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UserDto } from './app.dto';
import { JwtAuthGuard } from './authentication/guards/jwt.guard';
import { AuthService } from './authentication/auth/auth.service';
import type { Response } from 'express';
import { ConfigService } from '@nestjs/config';

@Controller()
export class AppController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  @Get('/')
  getServerStatus(): string {
    return 'Server is running!';
  }

  @UseGuards(JwtAuthGuard)
  @Get('/auth/me')
  getUserDetails(@Req() request: any): UserDto {
    return request.user;
  }

  @UseGuards(JwtAuthGuard)
  @Post('/auth/logout')
  @HttpCode(HttpStatus.OK)
  logout(@Req() request: any, @Res() res: Response) {
    const accessToken = request.cookies?.accessToken;

    // Blacklist the access token
    if (accessToken) {
      this.authService.blacklistToken(accessToken);
    }

    // Clear cookies
    res.clearCookie('accessToken', { path: '/', httpOnly: true });
    res.clearCookie('refreshToken', { path: '/', httpOnly: true });

    return res.json({
      message: 'Successfully logged out',
    });
  }
}
