import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { UserDto } from './app.dto';
import { JwtAuthGuard } from './authentication/guards/jwt.guard';

@Controller()
export class AppController {
  @Get('/')
  getServerStatus(): string {
    return 'Server is running!';
  }

  @UseGuards(JwtAuthGuard)
  @Get('/auth/me')
  getUserDetails(@Req() request: any): UserDto {
    return request.user;
  }
}
