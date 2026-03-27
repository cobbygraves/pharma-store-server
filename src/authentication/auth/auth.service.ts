import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { TokenBlacklistService } from '../services/token-blacklist.service';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private tokenBlacklistService: TokenBlacklistService,
  ) {}

  signAccessToken(payload: any, options?: any) {
    const defaultOptions = { expiresIn: '1d' };
    return this.jwtService.sign(payload, options || defaultOptions);
  }

  signRefreshToken(payload: any, options?: any) {
    const defaultOptions = { expiresIn: '7d' };
    return this.jwtService.sign(payload, {
      ...(options || defaultOptions),
      secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
    });
  }

  verifyAccessToken(token: string) {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  verifyRefreshToken(token: string) {
    try {
      return this.jwtService.verify(token, {
        secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
      });
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  async compareBcrypt(
    plainText: string,
    hashedValue: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainText, hashedValue);
  }

  async hashBcrypt(value: string): Promise<string> {
    return bcrypt.hash(value, 10);
  }

  blacklistToken(token: string): void {
    this.tokenBlacklistService.addToBlacklist(token);
  }

  isTokenBlacklisted(token: string): boolean {
    return this.tokenBlacklistService.isBlacklisted(token);
  }
}
