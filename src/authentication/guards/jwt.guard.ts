import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    // Try cookie first, then Authorization header
    const accessToken =
      request.cookies?.accessToken ||
      request.headers?.authorization?.replace('Bearer ', '');

    if (!accessToken) {
      throw new UnauthorizedException('Access token is missing');
    }

    // Check if token is blacklisted
    if (this.authService.isTokenBlacklisted(accessToken)) {
      throw new UnauthorizedException('Token has been invalidated');
    }

    const decoded = this.authService.verifyAccessToken(accessToken);
    if (!decoded) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // User is already attached by AuthContextInterceptor, but we can ensure it here
    request.user = decoded;
    return true;
  }
}
