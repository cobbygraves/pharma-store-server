// src/filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { logger } from 'src/lib/util';

@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private configService: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal Server Error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = exception.getResponse()['message'] || exception.message;
    } else if (exception instanceof Error) {
      message = exception.message;
      // Check custom error status property
      if ('status' in exception) {
        status = (exception as any).status;
      }
    }

    logger.error(`${request.method} ${request.url} - ${message}`);

    const errorResponse =
      this.configService.get<string>('NODE_ENV') === 'development'
        ? {
            error: {
              message,
              status,
              stack: exception instanceof Error ? exception.stack : undefined,
            },
          }
        : {
            error: { message, status },
          };

    response.status(status).json(errorResponse);
  }
}
