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
    const accessToken = request.cookies?.accessToken;

    if (!accessToken) {
      throw new UnauthorizedException('Access token is missing');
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
