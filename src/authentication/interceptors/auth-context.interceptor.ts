import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class AuthContextInterceptor implements NestInterceptor {
  constructor(private authService: AuthService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const accessToken = request.cookies?.accessToken;

    // If there's an access token, verify it and attach decoded data to req.user
    if (accessToken) {
      const decoded = this.authService.verifyAccessToken(accessToken);
      if (decoded) {
        request.user = decoded; // Now available in controllers as req.user
      }
    }

    return next.handle();
  }
}
